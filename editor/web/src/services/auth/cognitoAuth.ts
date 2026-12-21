import { logOutFromTenant } from "@reearth/services/config";
import {
  fetchAuthSession,
  getCurrentUser,
  signInWithRedirect,
  signOut,
  type AuthUser
} from "aws-amplify/auth";
import { useState, useEffect } from "react";

import type { AuthHook } from "./authHook";

const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : JSON.stringify(err);

export const useCognitoAuth = (): AuthHook => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const checkUser = async () => {
      try {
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
    // fetchAuthSession refreshes expired tokens with the refresh token.
    const { tokens } = await fetchAuthSession();
    const idToken = tokens?.idToken?.toString();
    if (!idToken) {
      throw new Error("No current user");
    }
    return idToken;
  };

  const login = () => {
    logOutFromTenant();
    signInWithRedirect().catch((err) => setError(errorMessage(err)));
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

  return {
    isAuthenticated: !!user,
    isLoading,
    error,
    getAccessToken,
    login,
    logout
  };
};
