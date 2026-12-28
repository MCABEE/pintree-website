import PublisherShell from "@/components/publisher/PublisherShell";

export const metadata = {
  title: "Publisher Dashboard",
  robots: { index: false, follow: false },
};

export default function PublisherLayout({ children }) {
  return <PublisherShell>{children}</PublisherShell>;
}
