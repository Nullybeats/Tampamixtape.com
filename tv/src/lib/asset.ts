/** Prefix a public-folder path with the app's base URL so it works at / and at /tv/. */
export const asset = (path: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + path
