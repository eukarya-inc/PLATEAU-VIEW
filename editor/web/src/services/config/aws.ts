import { Amplify, type ResourcesConfig } from "aws-amplify";
import "aws-amplify/auth/enable-oauth-listener";

export type CognitoParams = {
  region?: string;
  userPoolId?: string;
  userPoolWebClientId?: string;
  oauthScope?: string;
  oauthDomain?: string;
  oauthRedirectSignIn?: string;
  oauthRedirectSignOut?: string;
  oauthResponseType?: string;
};

const splitList = (value?: string) =>
  value
    ?.split(",")
    .map((v) => v.trim())
    .filter(Boolean) ?? [];

export const configureCognito = (cognitoConfig: CognitoParams) => {
  // Amplify v6 derives the region from the user pool ID, so `region` is not passed on.
  const {
    userPoolId,
    userPoolWebClientId,
    oauthScope,
    oauthDomain,
    oauthRedirectSignIn,
    oauthRedirectSignOut,
    oauthResponseType
  } = cognitoConfig ?? {};

  const config: ResourcesConfig = {
    Auth: {
      Cognito: {
        userPoolId: userPoolId ?? "",
        userPoolClientId: userPoolWebClientId ?? "",
        ...(oauthDomain
          ? {
              loginWith: {
                oauth: {
                  domain: oauthDomain,
                  scopes: splitList(oauthScope),
                  redirectSignIn: splitList(oauthRedirectSignIn),
                  redirectSignOut: splitList(oauthRedirectSignOut),
                  responseType: oauthResponseType === "token" ? "token" : "code"
                }
              }
            }
          : {})
      }
    }
  };

  Amplify.configure(config);
};
