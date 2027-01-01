import { pageMetadata } from '@/app/lib/site'

export const metadata = pageMetadata(
  'Training',
  'Timed practice scenarios that score dispatch decisions. Needs a sign-in.',
  '/training',
)

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
