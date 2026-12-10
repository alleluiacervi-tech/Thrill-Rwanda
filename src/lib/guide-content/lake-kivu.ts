import type { GuideContent } from "@/lib/guides";

export const lakeKivu: GuideContent = {
  slug: "lake-kivu-rwanda",
  title: "Lake Kivu, Rwanda: the towns, the trail and how to fit it in",
  kicker: "Planning the trip",
  description:
    "Lake Kivu in western Rwanda as the tourism board describes it: Rubavu, Karongi and Rusizi, the Congo Nile Trail, and where the lake fits between the gorillas and Nyungwe.",
  group: "Planning the trip",
  photo: "film",
  answer:
    "Lake Kivu is Rwanda's largest lake, {lake-kivu-area} of water along the country's western edge. Three towns sit on its Rwandan shore: Rubavu in the north, Karongi half way down and Rusizi in the south. Rubavu is {rubavu-volcanoes-drive} from Volcanoes National Park, so the lake fits after a gorilla trek or on the way to Nyungwe.",
  sections: [
    {
      heading: "The lake",
      blocks: [
        {
          p: "Lake Kivu lies in Africa's Great Rift Valley, ringed by mountains, with deep green water. Visit Rwanda, the tourism board's site, ranks it the sixth largest lake in Africa.",
        },
      ],
    },
    {
      heading: "The towns",
      blocks: [
        {
          list: [
            "Rubavu, once called Gisenyi, is the large town at the northern end: a waterfront of old mansions, hotels and lakeside bars, with sandy beaches and water sports.",
            "Karongi, half way along the lake, is a beach resort below hills of pine and eucalyptus, where fishermen sing as they paddle out at dawn and dusk.",
            "Rusizi, in the south of the lake, is where the Congo Nile Trail ends.",
          ],
        },
      ],
    },
    {
      heading: "The Congo Nile Trail",
      blocks: [
        {
          p: "The trail runs {congo-nile-trail-length} beside the lake, from Rubavu to Rusizi, through terraced hills and villages. The tourism board says the whole route takes {congo-nile-trail-duration}, and that single stages can be done on their own.",
        },
        {
          p: "On the water, kayaking tours are the tourism board's suggestion. On land, it is mountain biking or hiking a stage of the trail.",
        },
      ],
    },
    {
      heading: "Where it fits in a trip",
      blocks: [
        {
          list: [
            "After the gorillas: Rubavu is {rubavu-volcanoes-drive} from Volcanoes National Park, and Visit Rwanda calls it somewhere to relax after gorilla tracking.",
            "Between two parks: the same page describes Rubavu as a good stopover on the way to or from Nyungwe.",
            "For how the days add up, see [How many days in Rwanda?](/guides/how-many-days-in-rwanda).",
          ],
        },
      ],
    },
    {
      heading: "Before you go",
      blocks: [
        {
          p: "The lake lies along Rwanda's border with the DR Congo, and governments publish travel advice for the border area. Their current wording is quoted in [Is Rwanda safe to visit?](/guides/is-rwanda-safe-to-visit).",
        },
      ],
    },
  ],
  questions: [
    {
      q: "Where is Lake Kivu?",
      a: "In the west of Rwanda, in Africa's Great Rift Valley. It is Rwanda's largest lake, covering {lake-kivu-area}.",
    },
    {
      q: "How far is Lake Kivu from Volcanoes National Park?",
      a: "Rubavu, the town at the northern end of the lake, is {rubavu-volcanoes-drive} from the park, Visit Rwanda says.",
    },
    {
      q: "How long is the Congo Nile Trail?",
      a: "{congo-nile-trail-length}, from Rubavu to Rusizi. The tourism board allows {congo-nile-trail-duration} for all of it.",
    },
  ],
  sourceKeys: ["lake-kivu-karongi", "lake-kivu-activities"],
  bookable: [
    { href: "/experiences", label: "Trips across Rwanda, planned by our Kigali desk" },
    { href: "/tembera-iwacu", label: "Tembera i Wacu: dated trips you can join" },
    { href: "/enquire", label: "Send us your dates" },
  ],
  related: ["how-many-days-in-rwanda", "is-rwanda-safe-to-visit", "nyungwe-canopy-walk-and-chimpanzee-trekking-prices"],
  published: "2026-12-10",
};
