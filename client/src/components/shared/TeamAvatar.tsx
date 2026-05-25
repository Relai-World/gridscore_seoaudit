import { Avatar } from "@/components/ui/avatar";
import { teamPhotos, avatarColors } from "@/data/teamPhotos";

interface TeamAvatarProps {
  name: string;
  linkedinUrl: string;
  className?: string;
  imageClassName?: string;
}

export default function TeamAvatar({ name, linkedinUrl, className = "w-24 h-24", imageClassName = "w-full h-full object-cover rounded-full" }: TeamAvatarProps) {
  // Convert name to filename format
  const getFileName = (name: string) => {
    return name.toLowerCase().replace(/\s+/g, '-');
  };

  // Get the team member index for consistent colors
  const getMemberIndex = (name: string) => {
    const teamMembers = [
      "Raghavendra Maram", "Harshith Vuppala", "Navaneeth Monigari", 
      "Rishika Purella", "Ehsan Mohammed", "Virat", "Vyshnavi", "Ashutosh"
    ];
    return teamMembers.findIndex(member => member === name);
  };

  // Try to load actual photo first, fallback to professional avatar
  const getImageSrc = (name: string) => {
    const fileName = getFileName(name);
    return teamPhotos[fileName as keyof typeof teamPhotos] || `/team/${fileName}.jpg`;
  };

  // Professional avatar generator with specific colors for each team member
  const generateFallbackAvatar = (name: string) => {
    const memberIndex = getMemberIndex(name);
    const colorSet = memberIndex !== -1 ? avatarColors[memberIndex] : avatarColors[0];
    
    // Remove # from hex colors
    const bg = colorSet.bg.replace('#', '');
    const color = colorSet.color.replace('#', '');
    
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${bg}&color=${color}&size=200&bold=true&format=svg&rounded=false&font-size=0.35`;
  };

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    const target = e.target as HTMLImageElement;
    target.src = generateFallbackAvatar(name);
  };

  return (
    <Avatar className={`${className} mx-auto mb-4 border-2 border-gray-200 hover:border-[#3350a3] transition-all duration-300 shadow-sm hover:shadow-md`}>
      <img 
        src={getImageSrc(name)}
        alt={`${name} - Profile Picture`}
        className={imageClassName}
        loading="lazy"
        onError={handleImageError}
      />
    </Avatar>
  );
}