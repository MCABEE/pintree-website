import Section1 from "@/components/about/Section1";
import Section2 from "@/components/about/Section2";
import Section4 from "@/components/about/Section4";
import Section8 from "@/components/about/Section8";
import Section9 from "@/components/about/Section9";
import Footer from "@/components/Footer";

export const metadata = {
  title: { absolute: "Pintree | Social App for People, Communities & Discovery" },
  description:
    "Pintree is a social platform for meaningful connections. Meet people, join communities built around your interests, and discover conversations. Download the Pintree app.",
};

export default function Home() {
  return (
    <div className="">
      <Section1 />
      <Section2 />
      <Section4 />
      <Section8 />
      <Section9 />
      <Footer />
    </div>
  );
}
