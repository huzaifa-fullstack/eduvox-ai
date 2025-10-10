import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { Webhook } from "svix";
import * as Sentry from "@sentry/nextjs";

// Webhook to handle user creation from Clerk
export async function POST(request: NextRequest) {
  try {
    // Get the headers for webhook verification
    const headerPayload = await headers();
    const svix_id = headerPayload.get("svix-id");
    const svix_timestamp = headerPayload.get("svix-timestamp");
    const svix_signature = headerPayload.get("svix-signature");

    // If there are no headers, error out
    if (!svix_id || !svix_timestamp || !svix_signature) {
      return new Response("Error occurred -- no svix headers", {
        status: 400,
      });
    }

    // Get the body
    const payload = await request.json();
    const body = JSON.stringify(payload);

    // Create a new Svix instance with your webhook secret
    const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET || "");

    let evt;

    // Verify the payload with the headers
    try {
      evt = wh.verify(body, {
        "svix-id": svix_id,
        "svix-timestamp": svix_timestamp,
        "svix-signature": svix_signature,
      }) as {
        type: string;
        data: {
          id: string;
          email_addresses?: Array<{ email_address: string }>;
          first_name?: string;
          last_name?: string;
        };
      };
    } catch (err) {
      console.error("Error verifying webhook:", err);
      return new Response("Error occurred", {
        status: 400,
      });
    }

    // Handle the webhook
    const eventType = evt.type;

    if (eventType === "user.created") {
      const userId = evt.data.id;
      const userEmail = evt.data.email_addresses?.[0]?.email_address;
      // const firstName = evt.data.first_name; // Reserved for future use
      // const lastName = evt.data.last_name; // Reserved for future use

      if (!userId) {
        return NextResponse.json(
          { error: "No user ID provided" },
          { status: 400 }
        );
      }

      // Create Supabase client with service role key for admin operations
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        {
          auth: {
            autoRefreshToken: false,
            persistSession: false,
          },
        }
      );

      console.log(
        `🆕 Initializing data for new user: ${userId} (${userEmail})`
      );

      try {
        // Initialize user lifetime stats
        const { error: statsError } = await supabase
          .from("user_lifetime_stats")
          .upsert(
            {
              user_id: userId,
              total_companions_created: 0,
              total_sessions_completed: 0,
              monthly_conversations_count: 0,
              last_conversation_month: new Date().getMonth() + 1,
              last_conversation_year: new Date().getFullYear(),
            },
            {
              onConflict: "user_id",
              ignoreDuplicates: false, // Update if exists
            }
          );

        if (statsError) {
          console.error(
            "Failed to initialize user lifetime stats:",
            statsError
          );

          // Log to Sentry but don't fail the webhook
          Sentry.captureException(
            new Error(
              `User stats initialization failed: ${statsError.message}`
            ),
            {
              tags: {
                webhook: "user.created",
                userId: userId,
                userEmail: userEmail,
              },
              extra: {
                statsError: statsError.message,
                errorCode: statsError.code,
              },
            }
          );
        } else {
          console.log(`✅ User lifetime stats initialized for: ${userId}`);
        }

        // Optional: Initialize other user-specific data here
        // For example, default bookmarks, preferences, etc.

        console.log(`✅ Successfully initialized new user: ${userId}`);

        return NextResponse.json(
          {
            message: "User successfully initialized",
            userId,
            userEmail,
            initialized: {
              lifetime_stats: !statsError,
            },
          },
          { status: 200 }
        );
      } catch (error) {
        console.error("Error initializing user data:", error);

        // Log to Sentry
        Sentry.captureException(error, {
          tags: {
            webhook: "user.created",
            userId: userId,
            userEmail: userEmail,
          },
        });

        return NextResponse.json(
          {
            error: "Failed to initialize user data",
            userId,
            message: error instanceof Error ? error.message : "Unknown error",
          },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ message: "Event not handled" }, { status: 200 });
  } catch (error) {
    console.error("❌ Error in user creation webhook:", error);

    // Log to Sentry
    Sentry.captureException(error, {
      tags: {
        webhook: "user.created",
      },
    });

    return NextResponse.json(
      { error: "Failed to process user creation webhook" },
      { status: 500 }
    );
  }
}

// Only allow POST requests
export async function GET() {
  return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}
