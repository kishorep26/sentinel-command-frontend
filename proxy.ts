import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

// The dashboard is a public demo; per-user areas need a signed-in user.
const isProtected = createRouteMatcher([
  '/training(.*)',
  '/instructor(.*)',
])

export default clerkMiddleware(async (auth, req) => {
  if (isProtected(req)) await auth.protect()
})

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
