import { pageMetadata } from '@/app/lib/site'

export const metadata = pageMetadata(
  'Instructor',
  'Training sessions and scores of every trainee. Needs an instructor account.',
  '/instructor',
)

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
