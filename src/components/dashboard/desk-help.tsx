import Link from "next/link";
import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { Fold } from "@/components/dashboard/dash-ui";
import { NEXT_STEP, STAGE_WORDS } from "@/lib/enquiry-words";

type Guide = { title: string; steps: string[]; href?: string; open?: string };

const staffGuides = (base: string, finance: boolean): Guide[] =>
  finance
    ? [
        {
          title: "Record a payment",
          steps: ["Open Requests and choose the client's request.", "Go to Payments and costs.", "Open the receipt form, enter the amount and the bank reference, and save."],
          href: `${base}/enquiries`,
          open: "Open requests",
        },
      ]
    : [
        {
          title: "Answer a new request",
          steps: [
            "Open Requests and choose the New tab.",
            "Open the client's name and read what they asked for.",
            "Press WhatsApp, Call or Email to contact them.",
            "On the right, change the stage to “In conversation”, set a reminder, and save.",
          ],
          href: `${base}/enquiries?status=NEW`,
          open: "Open new requests",
        },
        {
          title: "Send a price to a client",
          steps: [
            "Open the request and make sure someone is looking after it.",
            "Under Quotes, open the quote form.",
            "Add each cost on its own line. The total adds itself up.",
            "Check the dates and the conditions, then send it.",
          ],
          href: `${base}/enquiries`,
          open: "Open requests",
        },
        {
          title: "Record that a client said yes",
          steps: ["Open the request.", "Under Quotes, record who accepted and how they told us.", "The stage changes to “Waiting for payment” by itself."],
        },
        {
          title: "Add a request that came by phone or WhatsApp",
          steps: ["Press New request.", "Fill in what the client told you.", "Tick that they agreed to be contacted, and save."],
          href: `${base}/enquiries/new`,
          open: "Add a request",
        },
      ];

const adminGuides: Guide[] = [
  {
    title: "Put a new trip on the website",
    steps: [
      "On Home, press Trip under “Add to the website”.",
      "Fill in the name, the price, the days and what is included.",
      "Add at least one good photo.",
      "Save, then publish. The list says “Live” when visitors can see it, and what is missing if they cannot.",
    ],
    href: "/admin/listings/new/tours",
    open: "Add a trip",
  },
  {
    title: "Set the Tembera i Wacu dates",
    steps: ["Open Tembera i Wacu under Website.", "Choose the 3, 5 or 10 day trip.", "Add the group date and the number of seats, then save."],
    href: "/admin/listings?kind=TEMBERA",
    open: "Open Tembera i Wacu",
  },
  {
    title: "Write a blog post",
    steps: ["Open Blog under Website and press New post.", "Write a title, a short summary and the story.", "Add a photo, look at the preview, then publish."],
    href: "/admin/blog",
    open: "Open the blog",
  },
  {
    title: "Send the newsletter",
    steps: [
      "Open Newsletter under Website and write the letter.",
      "Send yourself a test and read it on your phone.",
      "Send it. Only people who confirmed their email address receive it.",
    ],
    href: "/admin/newsletter",
    open: "Open the newsletter",
  },
  {
    title: "Give a colleague access",
    steps: ["Open Team and access under Settings.", "Add their name and email, and choose what they do.", "They receive an email to set their own password."],
    href: "/admin/users",
    open: "Open team and access",
  },
  {
    title: "Change the phone number, address or opening hours",
    steps: ["Open Business details under Settings.", "Change what you need and save. The website updates at once."],
    href: "/admin/settings",
    open: "Open business details",
  },
];

/** Short how-tos for the desk, in the words the screens use. */
export function DeskHelp({ base, finance = false }: { base: "/admin" | "/staff"; finance?: boolean }) {
  const guides = [...staffGuides(base, finance), ...(base === "/admin" ? adminGuides : [])];
  return (
    <>
      <DashboardHead
        title="How to use this"
        lede="Short steps for everyday jobs. You can also type what you want in the box at the top, such as “photo” or a client's name."
      />
      <div className="grid max-w-3xl gap-3">
        {guides.map((guide, i) => (
          <Fold key={guide.title} title={guide.title} open={i === 0}>
            <ol className="grid list-decimal gap-2 pl-5 text-sm leading-relaxed">
              {guide.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            {guide.href ? (
              <Link href={guide.href} className="mt-4 inline-block text-sm font-medium text-lake-700 hover:underline">
                {guide.open}
              </Link>
            ) : null}
          </Fold>
        ))}
        <Fold title="What each stage means">
          <dl className="divide-y divide-[var(--line)] text-sm">
            {Object.entries(STAGE_WORDS).map(([key, word]) => (
              <div key={key} className="grid gap-1 py-2.5 sm:grid-cols-[11rem_1fr]">
                <dt className="font-medium">{word}</dt>
                <dd className="text-[var(--ink-muted)]">{NEXT_STEP[key]}</dd>
              </div>
            ))}
          </dl>
        </Fold>
      </div>
    </>
  );
}
