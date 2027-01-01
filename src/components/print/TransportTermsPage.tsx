import { Fragment } from "react";

const TERMS = [
  "The Company carries the goods as packed at the owner's risk. The nature, contents, condition and value of the consignments are unknown to the Company.",
  "The Company does not guarantee delivery within any specified time and shall not be liable for any delay in transport or delivery not caused by negligence or default of the carrier or its agents or servants.",
  "In the event of any interruption of through communication or blockage of the customary route due to causes beyond the Company's control, it will be within the Company's discretion to carry the traffic by the next shortest open route. The conditions applicable to the customary route, including the Company's liability and freight, will apply, notwithstanding any additional carrier charges incurred for transport.",
  "The Company shall not be liable for any loss or damage due to pilferage, theft, weather conditions, strikes, riots, disturbances, fire, explosion or accident, provided all reasonable precautions have been taken.",
  "Goods should be collected from the Company's godown within one week of arrival. Thereafter, demurrage at one paisa per kg or part thereof per day will be charged. The consignee, consignor or receipt holder should ascertain the date and time of arrival from the Company.",
  "The Company undertakes to deliver the goods in the same order and condition as received to the consignor, the consignor's assignee or the holder of the receipt entitled to delivery.",
  "The Company has the right to re-weigh, re-classify and re-calculate rates at the place of destination before delivery for reasons assigned, and to collect any additional freight, commission or other charges.",
  "The minimum charge for a single consignment is 50 kg.",
  "The Company reserves the right to refuse goods for transport without assigning any reason.",
  "The Company may dispose of perishable goods remaining unclaimed after 48 hours of arrival without written notice to the consignor or receipt holder. The claimant will be entitled to the proceeds less freight and demurrage.",
  "The Company shall not be responsible if goods are detained, seized or confiscated by Government Authorities.",
  "The Company shall not be primarily liable to pay transport carriage and incidental charges, if any, at its main office in {city} or any agreed place.",
  "The Company may entrust goods to another lorry or transport service. If so, the other carrier will be deemed the Company's agent as between the consignor and the Company, and the Company remains responsible for the safety and due delivery of the goods at their destination.",
  "No enquiry will be entertained relating to any consignment after expiry of 30 days from the date of delivery.",
  "No suit lies against the Company in respect of any consignment without a written claim made on its behalf and submitted within 30 days from the date of booking or arrival at destination by the party concerned.",
  "The Company does not insure goods. If the consignor or consignee wants insurance, they must insure the goods at their own cost.",
  "The courts of {city} alone shall have jurisdiction in respect of claims or matters arising under this consignment for goods entrusted for transport.",
  "These conditions are subject to change without notice.",
] as const;

export function TransportTermsPage({
  companyCity,
  orientation = "portrait",
}: {
  companyCity: string;
  orientation?: "portrait" | "landscape";
}) {
  const configuredCity = companyCity.trim();
  const city = configuredCity ? configuredCity.toUpperCase() : "the registered city";

  return (
    <section className={`transport-terms-page transport-terms-page--${orientation}`}>
      <style>{`
        .transport-terms-page {
          box-sizing: border-box;
          break-inside: avoid;
          page-break-inside: avoid;
          width: 100%;
          max-width: 210mm;
          min-height: 297mm;
          margin-top: 1rem;
          margin-right: auto;
          margin-left: auto;
          padding: 5mm;
          border: 1px solid #111;
          background: #fff;
          color: #111;
          font-family: Arial, Helvetica, sans-serif;
          font-size: 9pt;
          line-height: 1.25;
        }
        .transport-terms-page--landscape {
          max-width: 297mm;
          min-height: 210mm;
        }
        .transport-terms-page--portrait {
          max-width: 210mm;
          min-height: 297mm;
        }

        @media print {
          .transport-terms-page--portrait {
            page: lr-pair;
            width: 210mm;
            height: 297mm;
            max-width: 210mm;
            min-height: 0;
            margin: 0;
            padding: 5mm;
            overflow: hidden;
          }
        }
        .transport-terms-page *,
        .transport-terms-page *::before,
        .transport-terms-page *::after {
          box-sizing: border-box;
        }
        .transport-terms-page h1 {
          margin: 0 0 0.6rem;
          text-align: center;
          font-size: 14pt;
          font-weight: 700;
        }
        .transport-terms-page ol {
          margin: 0;
          padding-left: 1.6rem;
        }
        .transport-terms-page li {
          break-inside: avoid;
          page-break-inside: avoid;
          padding-left: 0.2rem;
          margin-bottom: 0.2rem;
        }
        .transport-terms-page .transport-terms-driver {
          display: grid;
          grid-template-columns: 1fr 1.5fr;
          gap: 1rem;
          border-top: 1px solid #111;
          margin-top: 0.65rem;
          padding-top: 0.5rem;
          font-weight: 700;
        }
        .transport-terms-page .transport-terms-driver > div {
          display: flex;
          align-items: baseline;
          gap: 0.25rem;
        }
        .transport-terms-page .transport-terms-ack {
          border: 1px solid #111;
          margin-top: 0.5rem;
          padding: 0.5rem;
        }
        .transport-terms-page .transport-terms-ack h2 {
          margin: 0 0 0.6rem;
          text-align: center;
          font-size: 10pt;
          font-weight: 700;
          text-decoration: underline;
        }
        .transport-terms-page .transport-terms-ack p {
          display: flex;
          align-items: baseline;
          gap: 0.35rem;
          margin: 0.5rem 0 0;
        }
        .transport-terms-page .transport-terms-line {
          display: inline-block;
          min-width: 3rem;
          flex: 1;
          border-bottom: 1px dotted #111;
        }
        @media screen and (max-width: 640px) {
          .transport-terms-page {
            min-height: 0;
            padding: 0.75rem;
          }
        }
        @media print {
          .transport-terms-page {
            break-before: page;
            page-break-before: always;
            width: 100%;
            max-width: none;
            min-height: 0;
            margin: 0;
            padding: 0;
            border: 0;
          }
        }
      `}</style>
      <h1>TERMS &amp; CONDITIONS</h1>
      <ol>
        {TERMS.map((term, index) => (
          <li key={index}>
            {term.split("{city}").map((part, cityIndex, parts) => (
              <Fragment key={cityIndex}>
                {part}
                {cityIndex < parts.length - 1 && <strong>{city}</strong>}
              </Fragment>
            ))}
          </li>
        ))}
      </ol>
      <div className="transport-terms-driver">
        <div>Vehicle No.: <span className="transport-terms-line" /></div>
        <div>Driver&apos;s Name &amp; Lic. No.: <span className="transport-terms-line" /></div>
      </div>
      <div className="transport-terms-ack">
        <h2>ACKNOWLEDGEMENT</h2>
        <p>
          Received the goods in good condition. Consignee&apos;s / His Representative&apos;s Signature:
          <span className="transport-terms-line" />
          Date: <span className="transport-terms-line" />
        </p>
        <p>
          Consignee&apos;s / His Representative&apos;s Name &amp; Stamp:
          <span className="transport-terms-line" />
          Contact Number: <span className="transport-terms-line" />
        </p>
      </div>
    </section>
  );
}
