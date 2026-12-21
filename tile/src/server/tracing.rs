//! HTTP tracing and logging middleware.
//!
//! Provides trace context propagation from various cloud providers (W3C, Google Cloud, AWS, Cloudflare)
//! and structured logging for Google Cloud Logging.

use std::{
    future::Future,
    pin::Pin,
    task::{Context as TaskContext, Poll},
};

use http::{HeaderValue, Request};
use tower::{Layer, Service};
use tower_http::trace::{MakeSpan, OnRequest};
use tracing::Span;

use crate::logging::{TraceIds, set_trace_ids};

/// Cloud trace context extracted from request headers.
#[derive(Debug, Clone)]
pub(crate) struct CloudTraceContext {
    pub trace_id: String,
    pub span_id: Option<String>,
    pub sampled: bool,
}

/// Custom span maker that creates a request span.
#[derive(Clone, Debug)]
pub(crate) struct TracingMakeSpan;

impl<B> MakeSpan<B> for TracingMakeSpan {
    fn make_span(&mut self, request: &Request<B>) -> Span {
        tracing::info_span!(
            "request",
            method = %request.method(),
            uri = %request.uri(),
        )
    }
}

/// Custom on_request handler that logs when a request starts.
/// Attaches the request's trace IDs to the span so its logs carry `logging.googleapis.com/trace`.
#[derive(Clone, Debug)]
pub(crate) struct TracingOnRequest;

impl<B> OnRequest<B> for TracingOnRequest {
    fn on_request(&mut self, request: &Request<B>, span: &Span) {
        set_trace_ids(span, request_trace_ids(request.headers()));
        tracing::info!("<-- {} {}", request.method(), request.uri());
    }
}

/// Parse a trace ID from its first 32 hex digits, ignoring any other characters.
/// Shorter IDs are left-padded with zeros; an ID with no hex digits is 0.
fn parse_trace_id(s: &str) -> u128 {
    let hex: String = s
        .chars()
        .filter(|c| c.is_ascii_hexdigit())
        .take(32)
        .collect();
    u128::from_str_radix(&hex, 16).unwrap_or(0)
}

/// Parse a span ID from its first 16 hex digits, ignoring any other characters.
/// Shorter IDs are left-padded with zeros; an ID with no hex digits is 0.
fn parse_span_id(s: &str) -> u64 {
    let hex: String = s
        .chars()
        .filter(|c| c.is_ascii_hexdigit())
        .take(16)
        .collect();
    u64::from_str_radix(&hex, 16).unwrap_or(0)
}

/// Trace IDs for a request's logs: the incoming trace ID and sampled flag when a trace
/// header is present, otherwise a random trace ID. The span ID is always new.
fn request_trace_ids(headers: &http::HeaderMap) -> TraceIds {
    let mut ids = TraceIds::random();
    if let Some(ctx) = extract_trace_context(headers) {
        ids.trace_id = parse_trace_id(&ctx.trace_id);
        ids.sampled = ctx.sampled;
    }
    ids
}

/// Tower layer that logs httpRequest on response and injects trace headers.
/// Must be placed INSIDE TraceLayer so logs have trace correlation.
#[derive(Clone)]
pub(crate) struct HttpRequestLoggingLayer;

impl<S> Layer<S> for HttpRequestLoggingLayer {
    type Service = HttpRequestLoggingService<S>;

    fn layer(&self, inner: S) -> Self::Service {
        HttpRequestLoggingService { inner }
    }
}

/// Tower service that logs httpRequest fields on response and injects trace headers.
#[derive(Clone)]
pub(crate) struct HttpRequestLoggingService<S> {
    inner: S,
}

/// Inject trace context headers into response.
/// Adds both W3C traceparent and Google Cloud X-Cloud-Trace-Context headers.
fn inject_trace_headers<B>(
    response: &mut http::Response<B>,
    trace_context: Option<&CloudTraceContext>,
) {
    let Some(ctx) = trace_context else {
        return;
    };

    let trace_id = parse_trace_id(&ctx.trace_id);
    let span_id = ctx.span_id.as_deref().map_or(0, parse_span_id);

    // W3C traceparent: 00-{trace_id}-{span_id}-{flags}
    let flags = if ctx.sampled { "01" } else { "00" };
    let traceparent = format!("00-{trace_id:032x}-{span_id:016x}-{flags}");
    if let Ok(value) = HeaderValue::from_str(&traceparent) {
        response.headers_mut().insert("traceparent", value);
    }

    // Google Cloud X-Cloud-Trace-Context: TRACE_ID/SPAN_ID;o=TRACE_TRUE
    let trace_true = if ctx.sampled { "1" } else { "0" };
    let gcp_trace = format!("{trace_id:032x}/{span_id};o={trace_true}");
    if let Ok(value) = HeaderValue::from_str(&gcp_trace) {
        response
            .headers_mut()
            .insert("x-cloud-trace-context", value);
    }
}

impl<S, B, ResBody> Service<Request<B>> for HttpRequestLoggingService<S>
where
    S: Service<Request<B>, Response = http::Response<ResBody>> + Clone + Send + 'static,
    S::Error: Send,
    S::Future: Send,
    B: Send + 'static,
    ResBody: Send,
{
    type Response = S::Response;
    type Error = S::Error;
    type Future = Pin<Box<dyn Future<Output = Result<Self::Response, Self::Error>> + Send>>;

    fn poll_ready(&mut self, cx: &mut TaskContext<'_>) -> Poll<Result<(), Self::Error>> {
        self.inner.poll_ready(cx)
    }

    fn call(&mut self, request: Request<B>) -> Self::Future {
        // Capture request info for httpRequest logging
        let method = request.method().to_string();
        let uri = request.uri().to_string();

        // Extract trace context from request headers for response injection
        let trace_context = extract_trace_context(request.headers());

        let mut inner = self.inner.clone();
        std::mem::swap(&mut self.inner, &mut inner);

        let start = std::time::Instant::now();

        Box::pin(async move {
            let response = inner.call(request).await;

            // Log httpRequest on response (success or error)
            let latency = start.elapsed();
            let latency_secs = latency.as_secs_f64();

            match response {
                Ok(mut res) => {
                    let status = res.status().as_u16();

                    // Inject trace headers into response
                    inject_trace_headers(&mut res, trace_context.as_ref());

                    tracing::info!(
                        http_request.request_method = %method,
                        http_request.request_url = %uri,
                        http_request.status = status,
                        http_request.latency = format!("{:.6}s", latency_secs),
                        "--> {} {} {}",
                        method,
                        uri,
                        status
                    );
                    Ok(res)
                }
                Err(e) => {
                    tracing::error!(
                        http_request.request_method = %method,
                        http_request.request_url = %uri,
                        http_request.status = 500_u16,
                        http_request.latency = format!("{:.6}s", latency_secs),
                        "--> {} {} 500",
                        method,
                        uri
                    );
                    Err(e)
                }
            }
        })
    }
}

/// Extract trace context from various cloud provider headers.
/// Checks headers in order of priority:
/// 1. traceparent (W3C standard)
/// 2. X-Cloud-Trace-Context (Google Cloud)
/// 3. X-Amzn-Trace-Id (AWS X-Ray)
/// 4. cf-ray (Cloudflare)
fn extract_trace_context(headers: &http::HeaderMap) -> Option<CloudTraceContext> {
    // W3C traceparent: 00-{trace_id}-{span_id}-{flags}
    if let Some(value) = headers.get("traceparent").and_then(|v| v.to_str().ok()) {
        let parts: Vec<&str> = value.split('-').collect();
        if parts.len() >= 4 {
            let sampled = u8::from_str_radix(parts[3], 16)
                .map(|flags| (flags & 1) == 1)
                .unwrap_or(false);
            return Some(CloudTraceContext {
                trace_id: parts[1].to_string(),
                span_id: Some(parts[2].to_string()),
                sampled,
            });
        }
    }

    // Google Cloud: X-Cloud-Trace-Context: TRACE_ID/SPAN_ID;o=TRACE_TRUE
    if let Some(value) = headers
        .get("x-cloud-trace-context")
        .and_then(|v| v.to_str().ok())
    {
        let (trace_span, options) = value.split_once(';').unwrap_or((value, ""));
        let (trace_id, span_id) = trace_span
            .split_once('/')
            .map(|(t, s)| (t.to_string(), Some(s.to_string())))
            .unwrap_or_else(|| (trace_span.to_string(), None));
        let sampled = options.contains("o=1");
        return Some(CloudTraceContext {
            trace_id,
            span_id,
            sampled,
        });
    }

    // AWS X-Ray: X-Amzn-Trace-Id: Root=1-{timestamp}-{id};Parent=...;Sampled=...
    if let Some(value) = headers.get("x-amzn-trace-id").and_then(|v| v.to_str().ok()) {
        let mut trace_id = None;
        let mut span_id = None;
        let mut sampled = false;
        for part in value.split(';') {
            let part = part.trim();
            if let Some(root) = part.strip_prefix("Root=") {
                trace_id = Some(root.to_string());
            } else if let Some(parent) = part.strip_prefix("Parent=") {
                span_id = Some(parent.to_string());
            } else if part.strip_prefix("Sampled=") == Some("1") {
                sampled = true;
            }
        }
        if let Some(trace_id) = trace_id {
            return Some(CloudTraceContext {
                trace_id,
                span_id,
                sampled,
            });
        }
    }

    // Cloudflare: cf-ray: {ray_id}-{colo}
    if let Some(value) = headers.get("cf-ray").and_then(|v| v.to_str().ok()) {
        return Some(CloudTraceContext {
            trace_id: value.to_string(),
            span_id: None,
            sampled: false,
        });
    }

    None
}

#[cfg(test)]
mod tests {
    use http::HeaderMap;

    use super::*;

    fn headers(name: &'static str, value: &str) -> HeaderMap {
        let mut headers = HeaderMap::new();
        headers.insert(name, HeaderValue::from_str(value).unwrap());
        headers
    }

    #[test]
    fn request_trace_ids_follow_the_incoming_header() {
        let ids = request_trace_ids(&headers(
            "traceparent",
            "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01",
        ));
        assert_eq!(ids.trace_id, 0x4bf92f3577b34da6a3ce929d0e0e4736);
        assert!(ids.sampled);
        assert_ne!(ids.span_id, 0);

        let ids = request_trace_ids(&headers("x-cloud-trace-context", "abc/123;o=0"));
        assert_eq!(ids.trace_id, 0xabc);
        assert!(!ids.sampled);

        let ids = request_trace_ids(&HeaderMap::new());
        assert_ne!(ids.trace_id, 0);
        assert!(!ids.sampled);
    }

    #[test]
    fn injects_w3c_and_google_trace_headers() {
        let ctx = extract_trace_context(&headers(
            "traceparent",
            "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01",
        ));
        let mut response = http::Response::new(());
        inject_trace_headers(&mut response, ctx.as_ref());
        assert_eq!(
            response.headers()["traceparent"],
            "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
        );
        assert_eq!(
            response.headers()["x-cloud-trace-context"],
            "4bf92f3577b34da6a3ce929d0e0e4736/67667974448284343;o=1"
        );

        let ctx = extract_trace_context(&headers("cf-ray", "8a1b2c3d4e5f6789-NRT"));
        let mut response = http::Response::new(());
        inject_trace_headers(&mut response, ctx.as_ref());
        assert_eq!(
            response.headers()["traceparent"],
            "00-00000000000000008a1b2c3d4e5f6789-0000000000000000-00"
        );
    }
}
