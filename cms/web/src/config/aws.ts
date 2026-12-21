import { Amplify, type ResourcesConfig } from "aws-amplify";

export type CognitoParams = {
  cognitoRegion?: string;
  cognitoUserPoolId?: string;
  cognitoUserPoolWebClientId?: string;
  cognitoOauthScope?: string;
  cognitoOauthDomain?: string;
  cognitoOauthRedirectSignIn?: string;
  cognitoOauthRedirectSignOut?: string;
  cognitoOauthResponseType?: string;
};

// Amplify v6 takes redirect URLs as a list and picks the one matching the current origin.
const toUrlList = (value?: string) =>
  value
    ?.split(",")
    .map(url => url.trim())
    .filter(Boolean) ?? [];

export function configureCognito(cognito: CognitoParams) {
  const config: ResourcesConfig = {
    Auth: {
      Cognito: {
        userPoolId: cognito.cognitoUserPoolId ?? "",
        userPoolClientId: cognito.cognitoUserPoolWebClientId ?? "",
        loginWith: {
          oauth: {
            domain: cognito.cognitoOauthDomain ?? "",
            scopes: cognito.cognitoOauthScope?.split(", ") ?? [],
            redirectSignIn: toUrlList(cognito.cognitoOauthRedirectSignIn),
            redirectSignOut: toUrlList(cognito.cognitoOauthRedirectSignOut),
            responseType: cognito.cognitoOauthResponseType === "token" ? "token" : "code",
          },
        },
      },
    },
  };

  Amplify.configure(config);
}
