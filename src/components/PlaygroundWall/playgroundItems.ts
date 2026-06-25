export type PlaygroundItem = {
  src: string;
  type?: "image" | "video";
  caption?: string;
  coords?: [number, number];
  people?: string[];
  date?: string;
};

// Placeholder seed using existing assets — swap in real "Beyond Code" photos/clips later.
// (sky_video.mp4 demonstrates the looping-video tile support.)
export const playgroundItems: PlaygroundItem[] = [
  {
    src: "/assets/images/meonseesaw.jpeg",
    caption: "me, on a seesaw — figuring out balance, literally and otherwise.",
    date: "Jun 2026",
    people: ["Prabh"],
    coords: [47.5615, -52.7126], // St. John's, NL
  },
  {
    src: "/assets/images/sky_video.mp4",
    type: "video",
    caption: "the sky doing its thing on a walk home.",
    date: "May 2026",
    coords: [47.5705, -52.6819],
  },
  { src: "/assets/images/skill1.jpg" },
  { src: "/assets/images/fraud.jpg" },
  { src: "/assets/images/skill2.jpg" },
  { src: "/assets/images/recviz.jpg" },
  { src: "/assets/images/skill3.jpg" },
  { src: "/assets/images/chat_w_pdf.jpg" },
  { src: "/assets/images/skill4.jpg" },
  { src: "/assets/images/essay_scorer.jpg" },
  { src: "/assets/images/skill5.jpg" },
  { src: "/assets/images/Alice.jpg" },
  { src: "/assets/images/Multiple_Disease.jpg" },
  { src: "/assets/images/portfolio.png" },
  { src: "/assets/images/four.jpg" },
];
