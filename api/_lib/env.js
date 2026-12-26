// Hostingda (Vercel yoki Render) ishlayaptimi
export const isHosted = () => !!(process.env.VERCEL || process.env.RENDER || process.env.NODE_ENV === "production");
