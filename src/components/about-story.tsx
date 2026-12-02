import { ArrowUpRight } from "lucide-react";
import { AboutStoryTitle } from "./about-story-title";
import "./about-story.css";

const paragraphs = [
  "I’m Nagarjun Mallesh, a travel photographer who has spent nearly 10 years behind the camera. My story began when I was a little boy, watching my dad enthusiastically photograph my mom and us. On vacation, he’d have us pose in every corner and capture every moment of my and my siblings’ childhood. I always admired how focused he was, making sure each picture had just the right composition, lighting, and subject placement. This was long before digital cameras came along, when every roll of film mattered.",
  "When we got a digital camera for the house, I started using the film camera, copying my dad’s style and taking pictures just as he did. As I grew older and photography became a serious passion, I’d look through our family album to see how he captured the perfect moments, from me bowling in the street to candid pictures of my mom. His work inspired me to keep improving.",
  "For my 18th birthday, my dad gave me a DSLR, and I haven’t looked back since. I’ve traveled across India and to four other countries. With every trip, I discover something new about composition and photography, while my passion for capturing the world through my unique, offbeat perspective grows stronger. I’ve started trends and explored new perspectives not to gain followers, but to become the best photographer I can be.",
  "I created this photobook to share my work. Just as my dad’s photography inspired me, I hope to inspire someone to travel the world and take pictures not for likes or followers, but for themselves.",
];

export function AboutStory() {
  return (
    <section id="photography-story" className="about-story" aria-labelledby="about-story-title">
      <div className="wrap about-story-layout">
        <AboutStoryTitle />

        <div className="about-story-text">
          <p className="about-story-lead">{paragraphs[0]}</p>
          <div className="about-story-columns">
            <p>{paragraphs[1]}</p>
            <p>{paragraphs[2]}</p>
          </div>
          <p className="about-story-close">{paragraphs[3]}</p>
        </div>

        <a href="#work" className="btn btn--secondary about-link">
          Explore photobooks <ArrowUpRight size={17} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
