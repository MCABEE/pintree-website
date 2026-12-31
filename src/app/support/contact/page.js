import Footer from "@/components/Footer";
import ContactSupportView from "@/app/contact/ContactSupportView";

export const metadata = {
  title: "Contact Support",
  // Same content as /contact.
  alternates: { canonical: "/contact" },
  description: "Submit a support request to the Pintree support team.",
};

export default function SupportContactPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-white text-[#1b1c1c] selection:bg-[#c2e8fa] selection:text-[#001f29]">
      <ContactSupportView />
      <Footer />
    </div>
  );
}
