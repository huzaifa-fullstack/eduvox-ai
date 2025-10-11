import { SignIn } from "@clerk/nextjs";
import { ClerkSignInErrorBoundary } from "@/components/ClerkSignInErrorBoundary";

export default function Page() {
  return (
    <main className="flex items-center justify-center min-h-screen p-4">
      <ClerkSignInErrorBoundary>
        <SignIn
          appearance={{
            elements: {
              formButtonPrimary:
                "bg-orange-600 hover:bg-orange-700 text-sm normal-case",
            },
          }}
        />
      </ClerkSignInErrorBoundary>
    </main>
  );
}
