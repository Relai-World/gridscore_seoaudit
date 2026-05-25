import { Link } from "wouter";
import { ChevronRight, Home } from "lucide-react";
import Container from "@/components/ui/container";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export default function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <nav className="py-4 bg-gray-50 border-b border-gray-200">
      <Container>
        <ol className="flex items-center flex-wrap gap-2 text-sm text-gray-600">
          <li className="flex items-center">
            <Link href="/" className="hover:text-[#3350a3] transition-colors flex items-center">
              <Home className="h-4 w-4 mr-1" />
              <span>Home</span>
            </Link>
          </li>
          
          {items.map((item, index) => (
            <li key={index} className="flex items-center">
              <ChevronRight className="h-4 w-4 mx-1 text-gray-400" />
              {item.href ? (
                <Link href={item.href} className="hover:text-[#3350a3] transition-colors">
                  {item.label}
                </Link>
              ) : (
                <span className="font-medium text-gray-900 truncate max-w-[200px] md:max-w-md">
                  {item.label}
                </span>
              )}
            </li>
          ))}
        </ol>
      </Container>
    </nav>
  );
}
