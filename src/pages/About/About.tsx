import { useTranslation } from "react-i18next";
import SEO from "../../components/seo/SEO";
import Breadcrumb from "../../components/common/Breadcrumb";
import { SITE_CONFIG } from "../../constants/site";

export const About = () => {
  const { t } = useTranslation();

  return (
    <>
      <SEO
        title="About EduEpic: Who We Are & How We Verify Information"
        description="EduEpic is run by Rashid Hussain from Multan, Pakistan. Learn how we research and verify every scholarship and study abroad guide from official sources."
        path="/about"
      />

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumb items={[{ label: t("pages.about") }]} />

        <h1 className="mb-6 text-3xl font-extrabold text-slate-900 dark:text-white">About EduEpic</h1>

        <div className="prose prose-slate max-w-none dark:prose-invert">
          <p>
            EduEpic publishes clear, step-by-step guides on international scholarships, university
            admissions, student visas and life as an international student. Our goal is to help
            students, especially from Pakistan and South Asia, find reliable information in one
            place and apply with confidence.
          </p>

          <h2>Who runs EduEpic</h2>
          <p>
            EduEpic is founded and run by <strong>Rashid Hussain</strong>, based in Multan, Pakistan.
            Rashid researches and writes the guides on this site and keeps them updated when
            deadlines or requirements change.
          </p>

          <h2>What we cover</h2>
          <ul>
            <li>Fully funded scholarships for Bachelor, Master and PhD students</li>
            <li>Research internships and summer programmes</li>
            <li>Admission guides for public universities, especially in Germany and China</li>
            <li>Student visa requirements, documents and application steps</li>
            <li>Practical guides on banking, part-time jobs and student loans abroad</li>
          </ul>

          <h2>How we research and verify information</h2>
          <ul>
            <li>
              Every guide is based on the official scholarship, university or government website,
              and we link to that official source in the article.
            </li>
            <li>
              We check eligibility, funding, deadlines and required documents against the official
              source before publishing.
            </li>
            <li>
              When a programme announces a new intake or changes its rules, we update the article and
              its "Updated" date.
            </li>
            <li>
              We never charge students for information, and we are not an agent for any university or
              scholarship provider.
            </li>
          </ul>

          <h2>Important note</h2>
          <p>
            EduEpic is an independent information website. We are not the official provider of any
            scholarship. Always confirm the final details on the official website before you apply.
            Read our full <a href="/disclaimer">Disclaimer</a>.
          </p>

          <h2>Contact</h2>
          <p>
            Found an error or have a question about a guide? Email us at{" "}
            <a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a> or use our{" "}
            <a href="/contact">Contact page</a>. We read every message and correct mistakes quickly.
          </p>
        </div>
      </div>
    </>
  );
};

export default About;
