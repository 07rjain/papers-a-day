import type { PaperMeta } from "@/content/types";

const video = "/videos/47-dreambooth";

export const meta: PaperMeta = {
  number: 47,
  slug: "47-dreambooth",
  shortName: "DreamBooth",
  beginnerQuestion: "How can AI draw your own dog in a new scene?",
  whyToday: "A few photos can teach a generator which markings belong to a particular pet. The challenge is keeping those details while letting the pose, lighting and setting change.",
  leadIn: "A description can fill a space with a dog. Getting your particular dog into the picture requires more than the word “dog.”",
  title: "DreamBooth: Fine Tuning Text-to-Image Diffusion Models for Subject-Driven Generation",
  authors: "Nataniel Ruiz, Yuanzhen Li, Varun Jampani, Yael Pritch, Michael Rubinstein & Kfir Aberman · Google Research / Boston University · CVPR 2023",
  year: 2022,
  sent: "2026-12-18",
  url: "https://arxiv.org/abs/2208.12242",
  hook: "Teach a pretrained image generator to recognize one subject from a few photos while preserving its ability to draw other members of the same class.",
  abstract: "DreamBooth binds a rare identifier to a specific subject by fine-tuning a text-to-image diffusion model. A class-specific prior preservation loss uses images from the original model to retain class diversity. The resulting model can draw the subject in new settings, poses, and styles from text prompts.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Imagine all the reference photos of a dog were taken indoors. The generator already knows what dogs and beaches look like. DreamBooth shows it three to five photos captioned “a [V] dog,” where [V] represents a short sequence of rare tokens. The class word brings in knowledge of dogs. The identifier gives the model a way to ask for this particular dog, including in a new caption such as “a [V] dog on a beach.” The authors look up rare tokens in the vocabulary because a random string can split into familiar tokens."],
    ["Fine-tuning on a handful of photos can make the model repeat their backgrounds or poses, and even “a dog” may start producing the same dog. DreamBooth first uses the frozen original model to generate generic examples with “a dog.” It adds noise to both sets of images and trains one denoiser to recover each clean target from its noisy input and matching caption. Equation 2 adds subject reconstruction loss to λ times class reconstruction loss. The paper typically used λ = 1, around 1,000 training iterations, and around 1,000 generated class images."],
    ["The authors apply this to ", { text: "Imagen (#44)", href: "/papers/44-imagen" }, " and Stable Diffusion, an application of ", { text: "Latent Diffusion (#33)", href: "/papers/33-latent-diffusion" }, ". For Imagen they also fine-tune its super-resolution stages with lower noise augmentation to help retain fine details. For Stable Diffusion the appendix describes training the latent U-Net with the image decoder fixed. ", { text: "CLIP (#31)", href: "/papers/31-clip" }, " supplies two of the evaluation scores."],
    [{ text: "ControlNet (#37)", href: "/papers/37-controlnet" }, " adds a spatial condition such as a pose or edge map. DreamBooth adapts the generator so a text identifier can recall an identity. ", { text: "DALL·E 2 (#45)", href: "/papers/45-dalle-2" }, " uses a CLIP image embedding to condition its modified ", { text: "GLIDE (#46)", href: "/papers/46-glide" }, " decoder and make variations. GLIDE also fine-tunes for masked editing, where visible pixels give context. DreamBooth’s reference photos are used at fine-tuning time and the learned identifier is available in later text-only prompts."],
  ],
  question: "If every reference photo shows a dog on the same rug, how would you test whether the model learned the dog’s identity independently of the rug?",
  answer: "Generate several seeds for personalized prompts that ask for different surfaces and poses, then separately rate identity, requested setting, and unwanted rug appearances. Repeat with the plain class prompt to see whether generic dogs have also picked up the rug or the subject’s appearance.",
};
