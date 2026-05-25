import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import chatIconPath from "@assets/Screenshot 2025-09-15 at 3.51.40 PM_1757931701912.png";

export default function FloatingChatbot() {
  return (
    <>
      {/* Floating Chatbot Button - Redirects to Web Bot Page */}
      <div className="fixed bottom-24 right-6 z-50">
        <Link href="/chat-bot">
          <Button
            className="px-4 py-2 rounded-lg shadow-lg font-medium bg-gradient-to-r from-[#3250aa] to-[#1f2386] hover:from-[#1f2386] hover:to-[#3250aa] text-white transition-all duration-200"
          >
            <img src={chatIconPath} alt="AI Chat" className="h-5 w-5 mr-2" />
            AI Chat
          </Button>
        </Link>
      </div>
    </>
  );
}