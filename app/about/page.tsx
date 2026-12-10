import type { Metadata } from 'next'
import { FileText, ShieldCheck, Mail, Database } from 'lucide-react'
import LegalPage from '../components/LegalPage'
import { CURRENT_MANDATE } from '@/lib/constants/mandates'

export const metadata: Metadata = {
  title: 'About',
  description: `About Stormont Watch: tracking every vote in the Northern Ireland Assembly since ${CURRENT_MANDATE.startLabel}.`,
  openGraph: {
    title: 'About - Stormont Watch',
    description: `About Stormont Watch: tracking every vote in the Northern Ireland Assembly since ${CURRENT_MANDATE.startLabel}.`,
    images: [{ url: 'https://www.stormontwatch.com/opengraph-image-v2.png', width: 1200, height: 630, alt: 'Stormont Watch: NI Assembly Transparency' }],
  },
  alternates: { canonical: 'https://www.stormontwatch.com/about' },
}

export default function AboutPage() {
  return (
    <LegalPage
      eyebrow="Methodology"
      title="About Stormont Watch"
      intro={<>An independent civic accountability site tracking every recorded vote in the Northern Ireland Assembly since {CURRENT_MANDATE.startLabel}.</>}
      sections={[
        {
          id: 'mission',
          label: 'Our mission',
          title: 'What we are',
          Icon: FileText,
          children: (
            <>
              <p>
                Stormont Watch is an independent civic accountability site that tracks every recorded
                vote in the Northern Ireland Assembly since {CURRENT_MANDATE.startLabel}. Our aim is to make the
                Assembly&apos;s work accessible and understandable to every citizen.
              </p>
              <p>
                We believe democracy works better when people can see clearly how their elected
                representatives vote on the issues that affect their lives.
              </p>
            </>
          ),
        },
        {
          id: 'methodology',
          label: 'How we calculate',
          title: 'Methodology',
          Icon: ShieldCheck,
          children: (
            <>
              <p>
                Voting data is sourced directly from the NI Assembly Open Data API. Where noted,
                some figures such as voting attendance, party cohesion and cross-community agreement
                rates are calculations derived by Stormont Watch from the raw data. They are not
                published by the Assembly.
              </p>
              <p>
                The &quot;No Show&quot; category is derived by comparing the full list of current MLAs
                against those recorded as having voted in each division. Any MLA not recorded in the
                voting data for a division is marked as a No Show. Under the Assembly&apos;s Standing
                Orders, the Speaker cannot vote, nor can a Deputy Speaker while in the chair, so those
                divisions are left out of their attendance.
              </p>
            </>
          ),
        },
        {
          id: 'contact',
          label: 'Get in touch',
          title: 'Contact',
          Icon: Mail,
          children: (
            <p>
              For general enquiries or to report an error in our data, contact us at{' '}
              <a href="mailto:hello@stormontwatch.com">hello@stormontwatch.com</a>.
            </p>
          ),
        },
        {
          id: 'sources',
          label: 'Sources',
          title: 'Data attribution',
          Icon: Database,
          children: (
            <>
              <p>
                Voting data is sourced from the{' '}
                <a
                  href="http://data.niassembly.gov.uk"
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  NI Assembly Open Data API
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                , published by the Northern Ireland Assembly under its open data licence.
              </p>
              <p>
                Constituency boundary data is sourced from the OSNI Open Data Largescale Boundaries:
                Parliamentary Constituencies 2008 dataset, published by Ordnance Survey Northern
                Ireland via{' '}
                <a
                  href="https://admin.opendatani.gov.uk/"
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  Open Data NI
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>{' '}
                under the LPS Open Government Data Licence.
              </p>
              <p>
                Parliamentary copyright images are reproduced with the permission of the Northern Ireland Assembly Commission.
              </p>
            </>
          ),
        },
      ]}
    />
  )
}
