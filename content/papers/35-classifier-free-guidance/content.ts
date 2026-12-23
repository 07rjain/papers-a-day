import type { PaperMeta } from "@/content/types";

const video = "/videos/35-classifier-free-guidance";

export const meta: PaperMeta = {
  number: 35,
  slug: "35-classifier-free-guidance",
  shortName: "Classifier-Free Guidance",
  beginnerQuestion: "How closely should AI follow your description?",
  whyToday: "The guidance slider in many image tools changes how strongly the prompt steers each step. Turning it up can make a requested object clearer while making colors look unnatural.",
  leadIn: "A model can produce a convincing image and still leave out the red umbrella you asked for. We need a way to control the influence of those words.",
  title: "Classifier-Free Diffusion Guidance",
  authors: "Jonathan Ho and Tim Salimans",
  year: 2022,
  sent: "2026-12-06",
  url: "https://arxiv.org/abs/2207.12598",
  hook: "Ask one denoiser for two predictions, with and without a label, and amplify what the label changes.",
  abstract: "Ho and Salimans train one diffusion model with occasional label dropout so it can predict noise with or without a class label. At sampling time, extrapolating from the two predictions gives a fidelity–diversity trade-off similar to classifier guidance on ImageNet, using no separate classifier.",
  video: { src: video + "/explainer.mp4", poster: video + "/poster.jpg", captions: video + "/captions.vtt" },
  explanation: [
    ["Say a diffusion model is making a picture of a malamute. Its usual noise prediction tells the sampler how to make the current noisy image a little more like a plausible malamute. To find out what the label changes, ask the same model for a second prediction on the same noisy image, at the same noise level, with the label removed."],
    ["Take the difference between those predictions and add a weighted copy to the prediction made with the label. This pushes beyond the ordinary conditional prediction. A stronger push can make individual images look more typical of the class, while leaving fewer kinds of images in the collection. During training, the authors occasionally replace the label with a null token so the network learns how to answer both questions."],
    ["This changes what the sampler does with the noise predictions introduced in ", { text: "DDPM", href: "/papers/32-ddpm" }, ". The same idea can operate in the compressed space used in ", { text: "Latent Diffusion", href: "/papers/33-latent-diffusion" }, ". It also explains the guidance behind ", { text: "DiT’s best reported FIDs", href: "/papers/34-dit" }, "."],
    [{ text: "Read the paper (PDF)", href: "https://arxiv.org/pdf/2207.12598" }],
  ],
  question: "How would you choose a guidance weight for a collection meant to show unusual but recognizable examples of one class?",
  answer: "Generate collections at several weights with the same seeds and sampler. Compare class recognizability and the range of poses, backgrounds and appearances. Mild guidance is a reasonable starting point when both recognizability and variety matter.",
};
