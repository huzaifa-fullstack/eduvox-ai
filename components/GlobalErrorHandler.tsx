"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

export default function GlobalErrorHandler() {
  useEffect(() => {
    // Handle unhandled promise rejections
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error("Unhandled Promise Rejection:", event.reason);

      // Convert non-Error rejections to Error objects for better Sentry tracking
      let error: Error;

      if (event.reason instanceof Error) {
        error = event.reason;
      } else if (typeof event.reason === "string") {
        error = new Error(`Unhandled Promise Rejection: ${event.reason}`);
      } else if (typeof event.reason === "object" && event.reason !== null) {
        // Handle objects like the "Object Not Found Matching Id" errors
        const reasonStr = JSON.stringify(event.reason);
        error = new Error(`Unhandled Promise Rejection: ${reasonStr}`);
      } else {
        error = new Error(
          `Unhandled Promise Rejection: ${String(event.reason)}`
        );
      }

      // Capture to Sentry with additional context
      Sentry.captureException(error, {
        tags: {
          type: "unhandledRejection",
          handled: false,
          source: "globalErrorHandler",
        },
        extra: {
          originalReason: event.reason,
          reasonType: typeof event.reason,
          url: window.location.href,
          userAgent: navigator.userAgent,
        },
      });

      // Prevent the default unhandled rejection behavior
      event.preventDefault();
    };

    // Handle uncaught errors
    const handleError = (event: ErrorEvent) => {
      console.error("Uncaught Error:", event.error);

      Sentry.captureException(event.error || new Error(event.message), {
        tags: {
          type: "uncaughtError",
          handled: false,
          source: "globalErrorHandler",
        },
        extra: {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
          url: window.location.href,
        },
      });
    };

    // Add event listeners
    window.addEventListener("unhandledrejection", handleUnhandledRejection);
    window.addEventListener("error", handleError);

    // Cleanup
    return () => {
      window.removeEventListener(
        "unhandledrejection",
        handleUnhandledRejection
      );
      window.removeEventListener("error", handleError);
    };
  }, []);

  return null; // This component doesn't render anything
}
