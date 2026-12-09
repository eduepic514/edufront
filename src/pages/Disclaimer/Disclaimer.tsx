import SEO from "../../components/seo/SEO";
import Breadcrumb from "../../components/common/Breadcrumb";
import { SITE_CONFIG } from "../../constants/site";

export const Disclaimer = () => (
  <>
    <SEO
      title="Disclaimer | EduEpic"
      description="EduEpic is an independent information website, not an official scholarship provider. Always confirm details on the official website before applying."
      path="/disclaimer"
    />

    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: "Disclaimer" }]} />

      <h1 className="mb-6 text-3xl font-extrabold text-slate-900 dark:text-white">Disclaimer</h1>

      <div className="prose prose-slate max-w-none dark:prose-invert">
        <p>Last updated: December 9, 2026</p>

        <h2>Independent information website</h2>
        <p>
          EduEpic (www.eduepic.xyz) is an independent website that publishes general information
          about scholarships, admissions, student visas and studying abroad. We are not affiliated
          with, endorsed by or acting on behalf of any university, government, embassy or
          scholarship provider mentioned on this site, unless we clearly say so.
        </p>

        <h2>Accuracy of information</h2>
        <p>
          We research every article from official sources and try to keep it up to date. However,
          scholarship rules, deadlines, funding amounts and visa requirements can change at any time
          without notice. EduEpic does not guarantee that the information is complete, current or
          error-free. Always check the official website of the programme before you apply or make
          any decision.
        </p>

        <h2>No guarantee of admission or funding</h2>
        <p>
          Reading our guides does not guarantee admission, a scholarship, a visa or a job. Final
          decisions are made only by the relevant institution or authority.
        </p>

        <h2>We never ask for fees</h2>
        <p>
          EduEpic never charges students to apply for a scholarship and never asks for passwords,
          bank details or payment through social media or email. If someone asks you for money in
          our name, please do not pay and report it to us.
        </p>

        <h2>External links</h2>
        <p>
          Our articles link to official and third-party websites for your convenience. We are not
          responsible for the content, policies or availability of those websites.
        </p>

        <h2>Advertising</h2>
        <p>
          EduEpic may display advertisements, including ads served by Google AdSense. Ads are shown
          by third parties and do not mean that we endorse the advertised product or service. See
          our <a href="/privacy">Privacy Policy</a> for how advertising cookies work.
        </p>

        <h2>Contact</h2>
        <p>
          If you find an error, please email{" "}
          <a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a> and we will review and
          correct it.
        </p>
      </div>
    </div>
  </>
);

export default Disclaimer;
