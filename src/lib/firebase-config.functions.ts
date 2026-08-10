import { createServerFn } from "@tanstack/react-start";

export type PublicFirebaseConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
};

/**
 * Serves the Firebase web configuration from server-side secrets, so the
 * client never has to store credentials in the browser.
 */
export const getFirebaseConfig = createServerFn({ method: "GET" }).handler(async () => {
  const config: PublicFirebaseConfig = {
    apiKey: process.env["FIREBASE_API_KEY"] ?? "",
    authDomain: process.env["FIREBASE_AUTH_DOMAIN"] ?? "",
    projectId: process.env["FIREBASE_PROJECT_ID"] ?? "",
    storageBucket: process.env["FIREBASE_STORAGE_BUCKET"] ?? "",
    messagingSenderId: process.env["FIREBASE_MESSAGING_SENDER_ID"] ?? "",
    appId: process.env["FIREBASE_APP_ID"] ?? "",
  };

  const configured = Boolean(config.apiKey && config.projectId && config.appId);
  return { configured, config: configured ? config : null };
});
