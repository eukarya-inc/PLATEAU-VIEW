import { fetchAuthSession, getCurrentUser, signInWithRedirect, signOut } from "aws-amplify/auth";
import { useState, useEffect } from "react";

import { logOutFromTenant } from "@reearth-cms/config";

import AuthHook from "./AuthHook";

const errorMessage = (err: unknown) => (err instanceof Error ? err.message : JSON.stringify(err));

export const useCognitoAuth = (): AuthHook => {
  const [user, setUser] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const checkUser = async () => {
      try {
        // Waits for an in-flight hosted UI redirect to finish before reading the stored tokens.
        const cognitoUser = await getCurrentUser();
        setUser(cognitoUser);
      } catch (err) {
        setError(errorMessage(err));
      }
      setIsLoading(false);
    };

    checkUser();
  }, []);

  const getAccessToken = async () => {
    // Refreshes expired tokens with the stored refresh token.
    const { tokens } = await fetchAuthSession();
    const idToken = tokens?.idToken?.toString();
    if (!idToken) throw new Error("No current user");
    return idToken;
  };

  const login = () => {
    logOutFromTenant();
    signInWithRedirect().catch(err => setError(errorMessage(err)));
  };

  const logout = async () => {
    logOutFromTenant();
    try {
      await signOut();
      setUser(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return { user, isAuthenticated: !!user, isLoading, error, getAccessToken, login, logout };
};
