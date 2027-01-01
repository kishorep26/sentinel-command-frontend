import { pageMetadata } from '@/app/lib/site'

export const metadata = pageMetadata(
  'Dispatch simulation',
  'A live map of a simulated city: report an emergency in plain words and watch a simulated unit get assigned.',
  '/dashboard',
)

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
