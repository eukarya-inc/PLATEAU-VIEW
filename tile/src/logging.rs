//! Structured JSON logging for Google Cloud Logging.
//!
//! Each event is one JSON line in the format Cloud Run ingests: `severity`, `time`,
//! `logging.googleapis.com/sourceLocation`, an `httpRequest` object built from
//! `http_request.*` fields, and trace correlation fields taken from the request span.

use std::{collections::BTreeMap, fmt};

use serde::ser::{SerializeMap, SerializeSeq};
use serde_json::{Map, Value};
use time::{OffsetDateTime, format_description::well_known::Rfc3339};
use tracing::{Event, Level, Span, Subscriber, field::Field};
use tracing_subscriber::{
    Registry,
    field::Visit,
    fmt::{
        FmtContext, FormatEvent, FormattedFields,
        format::{JsonFields, Writer},
    },
    registry::{LookupSpan, SpanRef},
};

/// Trace identifiers attached to a span and written on every event inside it.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) struct TraceIds {
    pub trace_id: u128,
    pub span_id: u64,
    pub sampled: bool,
}

impl TraceIds {
    /// Fresh random identifiers for a request that carries no trace header.
    pub(crate) fn random() -> Self {
        Self {
            trace_id: fastrand::u128(1..),
            span_id: fastrand::u64(1..),
            sampled: false,
        }
    }
}

/// Attaches trace identifiers to `span` so the formatter can write them.
/// Does nothing when the span is disabled or the subscriber has no [`Registry`].
pub(crate) fn set_trace_ids(span: &Span, ids: TraceIds) {
    span.with_subscriber(|(id, dispatch)| {
        if let Some(span) = dispatch
            .downcast_ref::<Registry>()
            .and_then(|registry| registry.span(id))
        {
            span.extensions_mut().replace(ids);
        }
    });
}

/// A JSON formatting layer that writes Cloud Logging entries to stdout.
/// With a project ID, events inside a traced span carry `logging.googleapis.com/trace`.
pub fn layer<S>(
    project_id: Option<String>,
) -> tracing_subscriber::fmt::Layer<S, JsonFields, CloudLoggingFormat>
where
    S: Subscriber + for<'span> LookupSpan<'span>,
{
    tracing_subscriber::fmt::layer()
        .json()
        .event_format(CloudLoggingFormat { project_id })
}

/// Event formatter producing one Cloud Logging JSON entry per line.
pub struct CloudLoggingFormat {
    project_id: Option<String>,
}

impl<S> FormatEvent<S, JsonFields> for CloudLoggingFormat
where
    S: Subscriber + for<'span> LookupSpan<'span>,
{
    fn format_event(
        &self,
        ctx: &FmtContext<'_, S, JsonFields>,
        mut writer: Writer<'_>,
        event: &Event<'_>,
    ) -> fmt::Result {
        let mut buf = Vec::with_capacity(256);
        self.serialize(ctx, &mut serde_json::Serializer::new(&mut buf), event)
            .map_err(|_| fmt::Error)?;
        let line = std::str::from_utf8(&buf).map_err(|_| fmt::Error)?;
        writeln!(writer, "{line}")
    }
}

impl CloudLoggingFormat {
    fn serialize<S>(
        &self,
        ctx: &FmtContext<'_, S, JsonFields>,
        serializer: &mut serde_json::Serializer<&mut Vec<u8>>,
        event: &Event<'_>,
    ) -> Result<(), serde_json::Error>
    where
        S: Subscriber + for<'span> LookupSpan<'span>,
    {
        use serde::Serializer as _;

        let meta = event.metadata();
        let time = OffsetDateTime::now_utc()
            .format(&Rfc3339)
            .map_err(serde::ser::Error::custom)?;

        let mut map = serializer.serialize_map(None)?;
        map.serialize_entry("time", &time)?;
        map.serialize_entry("target", meta.target())?;

        if let Some(file) = meta.file() {
            let mut location = Map::new();
            location.insert("file".into(), file.into());
            if let Some(line) = meta.line() {
                location.insert("line".into(), line.to_string().into());
            }
            map.serialize_entry("logging.googleapis.com/sourceLocation", &location)?;
        }

        let span = event
            .parent()
            .and_then(|id| ctx.span(id))
            .or_else(|| ctx.lookup_current());

        if let Some(span) = &span {
            map.serialize_entry("span", &span_fields(span))?;
            map.serialize_entry("spans", &SpanList(ctx))?;

            if let Some(project_id) = &self.project_id
                && let Some(ids) = nearest_trace_ids(span)
            {
                map.serialize_entry(
                    "logging.googleapis.com/spanId",
                    &format!("{:016x}", ids.span_id),
                )?;
                map.serialize_entry(
                    "logging.googleapis.com/trace",
                    &format!("projects/{project_id}/traces/{:032x}", ids.trace_id),
                )?;
                if ids.sampled {
                    map.serialize_entry("logging.googleapis.com/trace_sampled", &true)?;
                }
            }
        }

        let mut fields = FieldCollector::default();
        event.record(&mut fields);

        let severity = fields
            .values
            .remove("severity")
            .map(|value| value.as_str().map_or("DEFAULT", severity_from_name))
            .unwrap_or_else(|| severity_from_level(meta.level()));
        map.serialize_entry("severity", severity)?;

        let mut http_request = BTreeMap::new();
        let mut labels = BTreeMap::new();
        for (key, value) in fields.values {
            match key.split_once('.') {
                Some(("http_request", sub)) => {
                    http_request.insert(camel_case(sub), value);
                }
                Some(("labels", sub)) => {
                    labels.insert(camel_case(sub), value_to_string(value));
                }
                None if key == "insert_id" => {
                    map.serialize_entry(
                        "logging.googleapis.com/insertId",
                        &value_to_string(value),
                    )?;
                }
                _ => map.serialize_entry(&camel_case(key), &value)?,
            }
        }
        if !http_request.is_empty() {
            map.serialize_entry("httpRequest", &http_request)?;
        }
        if !labels.is_empty() {
            map.serialize_entry("logging.googleapis.com/labels", &labels)?;
        }
        SerializeMap::end(map)
    }
}

/// The trace IDs of `span` or of its closest ancestor that has them.
fn nearest_trace_ids<S>(span: &SpanRef<'_, S>) -> Option<TraceIds>
where
    S: for<'span> LookupSpan<'span>,
{
    span.scope()
        .find_map(|span| span.extensions().get::<TraceIds>().copied())
}

/// The span's recorded fields as a JSON object, followed by its `name`.
fn span_fields<S>(span: &SpanRef<'_, S>) -> SpanFields
where
    S: for<'span> LookupSpan<'span>,
{
    let fields = span
        .extensions()
        .get::<FormattedFields<JsonFields>>()
        .and_then(|formatted| serde_json::from_str::<Value>(formatted).ok())
        .and_then(|value| match value {
            Value::Object(map) => Some(map),
            _ => None,
        })
        .unwrap_or_default();
    SpanFields {
        fields,
        name: span.name(),
    }
}

struct SpanFields {
    fields: Map<String, Value>,
    name: &'static str,
}

impl serde::Serialize for SpanFields {
    fn serialize<R: serde::Serializer>(&self, serializer: R) -> Result<R::Ok, R::Error> {
        let mut map = serializer.serialize_map(Some(self.fields.len() + 1))?;
        for (key, value) in &self.fields {
            map.serialize_entry(key, value)?;
        }
        map.serialize_entry("name", self.name)?;
        map.end()
    }
}

/// Every span from the root to the currently entered one.
struct SpanList<'a, 'ctx, S>(&'a FmtContext<'ctx, S, JsonFields>)
where
    S: Subscriber + for<'span> LookupSpan<'span>;

impl<S> serde::Serialize for SpanList<'_, '_, S>
where
    S: Subscriber + for<'span> LookupSpan<'span>,
{
    fn serialize<R: serde::Serializer>(&self, serializer: R) -> Result<R::Ok, R::Error> {
        let mut list = serializer.serialize_seq(None)?;
        if let Some(leaf) = self.0.lookup_current() {
            for span in leaf.scope().from_root() {
                list.serialize_element(&span_fields(&span))?;
            }
        }
        list.end()
    }
}

#[derive(Default)]
struct FieldCollector {
    values: BTreeMap<&'static str, Value>,
}

impl Visit for FieldCollector {
    fn record_i64(&mut self, field: &Field, value: i64) {
        self.values.insert(field.name(), value.into());
    }

    fn record_u64(&mut self, field: &Field, value: u64) {
        self.values.insert(field.name(), value.into());
    }

    fn record_bool(&mut self, field: &Field, value: bool) {
        self.values.insert(field.name(), value.into());
    }

    fn record_str(&mut self, field: &Field, value: &str) {
        self.values.insert(field.name(), value.into());
    }

    fn record_debug(&mut self, field: &Field, value: &dyn fmt::Debug) {
        self.values
            .insert(field.name(), format!("{value:?}").into());
    }
}

fn value_to_string(value: Value) -> String {
    match value {
        Value::String(value) => value,
        other => other.to_string(),
    }
}

fn severity_from_level(level: &Level) -> &'static str {
    match *level {
        Level::TRACE | Level::DEBUG => "DEBUG",
        Level::INFO => "INFO",
        Level::WARN => "WARNING",
        Level::ERROR => "ERROR",
    }
}

/// Maps an explicit `severity` field to a Cloud Logging severity; unknown names are `DEFAULT`.
fn severity_from_name(name: &str) -> &'static str {
    match name.to_lowercase().as_str() {
        "debug" | "trace" => "DEBUG",
        "info" => "INFO",
        "notice" => "NOTICE",
        "warn" | "warning" => "WARNING",
        "error" => "ERROR",
        "critical" => "CRITICAL",
        "alert" => "ALERT",
        "emergency" => "EMERGENCY",
        _ => "DEFAULT",
    }
}

/// Converts a field name such as `request_method` to `requestMethod`.
fn camel_case(name: &str) -> String {
    let mut words: Vec<String> = Vec::new();
    let mut current = String::new();
    let mut prev_lower = false;
    for c in name.chars() {
        if !c.is_alphanumeric() {
            if !current.is_empty() {
                words.push(std::mem::take(&mut current));
            }
            prev_lower = false;
            continue;
        }
        if c.is_uppercase() && prev_lower && !current.is_empty() {
            words.push(std::mem::take(&mut current));
        }
        prev_lower = c.is_lowercase() || c.is_numeric();
        current.push(c);
    }
    if !current.is_empty() {
        words.push(current);
    }

    let mut out = String::with_capacity(name.len());
    for (i, word) in words.iter().enumerate() {
        let lower = word.to_lowercase();
        if i == 0 {
            out.push_str(&lower);
        } else {
            let mut chars = lower.chars();
            if let Some(first) = chars.next() {
                out.extend(first.to_uppercase());
                out.push_str(chars.as_str());
            }
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use std::sync::{Arc, Mutex};

    use tracing_subscriber::{fmt::MakeWriter, layer::SubscriberExt};

    use super::*;

    #[derive(Clone, Default)]
    struct Buffer(Arc<Mutex<Vec<u8>>>);

    impl std::io::Write for Buffer {
        fn write(&mut self, data: &[u8]) -> std::io::Result<usize> {
            self.0.lock().unwrap().extend_from_slice(data);
            Ok(data.len())
        }

        fn flush(&mut self) -> std::io::Result<()> {
            Ok(())
        }
    }

    impl<'a> MakeWriter<'a> for Buffer {
        type Writer = Self;

        fn make_writer(&'a self) -> Self::Writer {
            self.clone()
        }
    }

    fn capture(project_id: Option<&str>, f: impl FnOnce()) -> Vec<Value> {
        let buffer = Buffer::default();
        let subscriber = tracing_subscriber::registry()
            .with(layer(project_id.map(String::from)).with_writer(buffer.clone()));
        tracing::subscriber::with_default(subscriber, f);
        let output = String::from_utf8(buffer.0.lock().unwrap().clone()).unwrap();
        output
            .lines()
            .map(|line| serde_json::from_str(line).unwrap())
            .collect()
    }

    #[test]
    fn writes_trace_fields_and_http_request() {
        let ids = TraceIds {
            trace_id: 0x4bf92f3577b34da6a3ce929d0e0e4736,
            span_id: 0x00f067aa0ba902b7,
            sampled: true,
        };
        let lines = capture(Some("my-project"), || {
            let span = tracing::info_span!("request", method = "GET", uri = "/a");
            set_trace_ids(&span, ids);
            let _guard = span.enter();
            tracing::info!(
                http_request.request_method = "GET",
                http_request.status = 200_u16,
                "--> GET /a 200"
            );
        });

        let entry = &lines[0];
        assert_eq!(entry["severity"], "INFO");
        assert_eq!(entry["message"], "--> GET /a 200");
        assert_eq!(entry["target"], module_path!());
        assert_eq!(
            entry["logging.googleapis.com/trace"],
            "projects/my-project/traces/4bf92f3577b34da6a3ce929d0e0e4736"
        );
        assert_eq!(entry["logging.googleapis.com/spanId"], "00f067aa0ba902b7");
        assert_eq!(entry["logging.googleapis.com/trace_sampled"], true);
        assert_eq!(
            entry["httpRequest"],
            serde_json::json!({ "requestMethod": "GET", "status": 200 })
        );
        assert_eq!(
            entry["span"],
            serde_json::json!({ "method": "GET", "uri": "/a", "name": "request" })
        );
        assert_eq!(entry["spans"].as_array().unwrap().len(), 1);
        let location = &entry["logging.googleapis.com/sourceLocation"];
        assert!(location["file"].as_str().unwrap().ends_with("logging.rs"));
        assert!(location["line"].is_string());
        let time = entry["time"].as_str().unwrap();
        assert!(time.contains('T') && time.ends_with('Z'), "{time}");
    }

    #[test]
    fn omits_trace_fields_without_project_or_span() {
        let lines = capture(None, || {
            let span = tracing::info_span!("request");
            set_trace_ids(&span, TraceIds::random());
            span.in_scope(|| tracing::warn!("inside"));
        });
        assert!(lines[0].get("logging.googleapis.com/trace").is_none());
        assert_eq!(lines[0]["severity"], "WARNING");

        let lines = capture(Some("my-project"), || {
            tracing::error!(error = "boom", "outside")
        });
        assert!(lines[0].get("span").is_none());
        assert!(lines[0].get("logging.googleapis.com/trace").is_none());
        assert_eq!(lines[0]["severity"], "ERROR");
        assert_eq!(lines[0]["error"], "boom");
    }

    #[test]
    fn unsampled_trace_omits_trace_sampled() {
        let lines = capture(Some("p"), || {
            let span = tracing::info_span!("request");
            set_trace_ids(&span, TraceIds::random());
            span.in_scope(|| tracing::info!("x"));
        });
        assert!(lines[0]["logging.googleapis.com/trace"].is_string());
        assert!(
            lines[0]
                .get("logging.googleapis.com/trace_sampled")
                .is_none()
        );
    }

    #[test]
    fn severity_field_overrides_level() {
        let lines = capture(None, || {
            tracing::info!(
                severity = "notice",
                labels.build_id = 7,
                insert_id = "abc",
                "x"
            )
        });
        assert_eq!(lines[0]["severity"], "NOTICE");
        assert_eq!(
            lines[0]["logging.googleapis.com/labels"],
            serde_json::json!({ "buildId": "7" })
        );
        assert_eq!(lines[0]["logging.googleapis.com/insertId"], "abc");
    }

    #[test]
    fn camel_cases_field_names() {
        assert_eq!(camel_case("message"), "message");
        assert_eq!(camel_case("request_method"), "requestMethod");
        assert_eq!(camel_case("response_size_bytes"), "responseSizeBytes");
        assert_eq!(camel_case("userAgent"), "userAgent");
        assert_eq!(camel_case("a.b"), "aB");
    }
}
