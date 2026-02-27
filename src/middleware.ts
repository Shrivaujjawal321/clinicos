import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/login",
  },
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/queue/:path*",
    "/patients/:path*",
    "/appointments/:path*",
    "/prescriptions/:path*",
    "/billing/:path*",
    "/reports/:path*",
    "/settings/:path*",
    "/doctors/:path*",
    "/doctor/:path*",
  ],
};
