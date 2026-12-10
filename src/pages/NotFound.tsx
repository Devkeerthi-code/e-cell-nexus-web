import { Link } from "react-router-dom";
import { usePageContent } from "@/content";
import { usePageMeta } from "@/lib/usePageMeta";
import { PageHeader } from "@/components/PageHeader";

export default function NotFound() {
  const { notFound } = usePageContent("site");
  usePageMeta(notFound.meta);
  return (
    <>
      <PageHeader kicker={notFound.kicker} title={notFound.title} lead={notFound.text} />
      <div className="mx-auto max-w-page px-6 pb-8 pt-16">
        <Link to={notFound.cta.href} className="btn btn-gold">
          {notFound.cta.label}
        </Link>
      </div>
    </>
  );
}
