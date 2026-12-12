import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  // Create an unmodified response
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    'https://tauhscbkagspofmfbqlx.supabase.co'
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRhdWhzY2JrYWdzcG9mbWZicWx4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE3NzQ2NjMsImV4cCI6MjA5NzM1MDY2M30.RwP6pdeWZA0s8pd0l4M_5BbogOByf51UskrMLnNXeGQ'

  // Create the server-side Supabase client
  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        // Add the type definition right here:
        setAll(cookiesToSet: { name: string; value: string; options: any }[]) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    } // <-- Removed extra brace, and added the closing parenthesis on the next line
  )

  // IMPORTANT: This refreshes the session and gets the user
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Protect the /admin routes
  const isTargetingAdminRoute = request.nextUrl.pathname.startsWith('/admin')
  const isTargetingLoginRoute = request.nextUrl.pathname.startsWith('/admin/login')

  if (isTargetingAdminRoute && !isTargetingLoginRoute) {
    // If the user is NOT logged in, redirect them to the login page
    if (!user) {
      const loginUrl = request.nextUrl.clone()
      loginUrl.pathname = '/admin/login/'
      return NextResponse.redirect(loginUrl)
    }
  }

  // If the user IS logged in and tries to go to the login page, redirect them to the dashboard
  if (user && isTargetingLoginRoute) {
    const dashboardUrl = request.nextUrl.clone()
    dashboardUrl.pathname = '/admin/dashboard/'
    return NextResponse.redirect(dashboardUrl)
  }

  return supabaseResponse
}

// Specify exactly which routes the middleware should run on
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (e.g. .svg, .png, .jpg)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}