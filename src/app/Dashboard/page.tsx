import Image from "next/image";
import ProjectTracker from "@/client-components/ProjectTracker";
import TrackerHeroSection from "@/client-components/TrackerHeroSection";


export default function Home() {
  return (
    <div>

        <TrackerHeroSection/>
        <ProjectTracker />
    </div>
  );
}
