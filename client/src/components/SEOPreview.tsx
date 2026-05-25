import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Search, Globe, Twitter } from "lucide-react";

interface BlogFormData {
  title: string;
  slug: string;
  excerpt: string;
  metaTitle: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  featuredImage: string;
  category: string;
}

interface SEOPreviewProps {
  formData: BlogFormData;
  siteUrl?: string;
}

export default function SEOPreview({ formData, siteUrl = "https://yourwebsite.com" }: SEOPreviewProps) {
  const getSearchTitle = () => formData.metaTitle || formData.title;
  const getSearchDescription = () => formData.metaDescription || formData.excerpt;
  const getSearchUrl = () => `${siteUrl}/blog/${formData.slug}`;
  
  const getOGTitle = () => formData.ogTitle || formData.metaTitle || formData.title;
  const getOGDescription = () => formData.ogDescription || formData.metaDescription || formData.excerpt;
  const getOGImage = () => formData.ogImage || formData.featuredImage;
  
  const getTwitterTitle = () => formData.twitterTitle || formData.ogTitle || formData.metaTitle || formData.title;
  const getTwitterDescription = () => formData.twitterDescription || formData.ogDescription || formData.metaDescription || formData.excerpt;
  const getTwitterImage = () => formData.twitterImage || formData.ogImage || formData.featuredImage;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search className="h-5 w-5" />
          SEO Preview
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="google" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="google" className="flex items-center gap-2">
              <Search className="h-4 w-4" />
              Google
            </TabsTrigger>
            <TabsTrigger value="facebook" className="flex items-center gap-2">
              <Globe className="h-4 w-4" />
              Facebook
            </TabsTrigger>
            <TabsTrigger value="twitter" className="flex items-center gap-2">
              <Twitter className="h-4 w-4" />
              Twitter
            </TabsTrigger>
          </TabsList>

          {/* Google Search Results Preview */}
          <TabsContent value="google" className="mt-4">
            <div className="bg-white border rounded-lg p-4">
              <div className="mb-2">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-4 h-4 bg-blue-600 rounded-full flex items-center justify-center">
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                  <span className="text-sm text-green-700">{getSearchUrl()}</span>
                </div>
                <h3 className="text-xl text-blue-600 font-normal hover:underline cursor-pointer">
                  {getSearchTitle()}
                </h3>
                {getSearchTitle().length > 60 && (
                  <Badge variant="destructive" className="text-xs mt-1">
                    Title too long ({getSearchTitle().length}/60)
                  </Badge>
                )}
              </div>
              <p className="text-sm text-gray-600 leading-5">
                {getSearchDescription()}
              </p>
              {getSearchDescription().length > 160 && (
                <Badge variant="destructive" className="text-xs mt-2">
                  Description too long ({getSearchDescription().length}/160)
                </Badge>
              )}
              {formData.category && (
                <div className="mt-2">
                  <Badge variant="secondary" className="text-xs">
                    {formData.category}
                  </Badge>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Facebook/Open Graph Preview */}
          <TabsContent value="facebook" className="mt-4">
            <div className="bg-white border rounded-lg overflow-hidden">
              {getOGImage() && (
                <div className="aspect-[1.91/1] bg-gray-200 relative overflow-hidden">
                  <img 
                    src={getOGImage()} 
                    alt="Preview" 
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const parent = target.parentElement;
                      if (parent) {
                        parent.innerHTML = '<div class="flex items-center justify-center h-full text-gray-400">Image not available</div>';
                      }
                    }}
                  />
                </div>
              )}
              <div className="p-4">
                <div className="text-xs text-gray-500 uppercase mb-2">
                  {new URL(siteUrl).hostname}
                </div>
                <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">
                  {getOGTitle()}
                </h3>
                {getOGTitle().length > 60 && (
                  <Badge variant="destructive" className="text-xs mb-2">
                    Title too long ({getOGTitle().length}/60)
                  </Badge>
                )}
                <p className="text-sm text-gray-600 line-clamp-2">
                  {getOGDescription()}
                </p>
                {getOGDescription().length > 160 && (
                  <Badge variant="destructive" className="text-xs mt-2">
                    Description too long ({getOGDescription().length}/160)
                  </Badge>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Twitter Card Preview */}
          <TabsContent value="twitter" className="mt-4">
            <div className="bg-white border rounded-2xl overflow-hidden">
              {getTwitterImage() && (
                <div className="aspect-[2/1] bg-gray-200 relative overflow-hidden">
                  <img 
                    src={getTwitterImage()} 
                    alt="Preview" 
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const parent = target.parentElement;
                      if (parent) {
                        parent.innerHTML = '<div class="flex items-center justify-center h-full text-gray-400">Image not available</div>';
                      }
                    }}
                  />
                </div>
              )}
              <div className="p-4">
                <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">
                  {getTwitterTitle()}
                </h3>
                {getTwitterTitle().length > 70 && (
                  <Badge variant="destructive" className="text-xs mb-2">
                    Title too long ({getTwitterTitle().length}/70)
                  </Badge>
                )}
                <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                  {getTwitterDescription()}
                </p>
                {getTwitterDescription().length > 200 && (
                  <Badge variant="destructive" className="text-xs mb-2">
                    Description too long ({getTwitterDescription().length}/200)
                  </Badge>
                )}
                <div className="text-xs text-gray-500">
                  {new URL(siteUrl).hostname}
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* SEO Score Indicators */}
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h4 className="font-semibold mb-3">SEO Checklist</h4>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm">Meta Title</span>
              <Badge variant={getSearchTitle() && getSearchTitle().length <= 60 ? "default" : "destructive"}>
                {getSearchTitle() && getSearchTitle().length <= 60 ? "✓" : "✗"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Meta Description</span>
              <Badge variant={getSearchDescription() && getSearchDescription().length <= 160 ? "default" : "destructive"}>
                {getSearchDescription() && getSearchDescription().length <= 160 ? "✓" : "✗"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Open Graph Image</span>
              <Badge variant={getOGImage() ? "default" : "secondary"}>
                {getOGImage() ? "✓" : "○"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Twitter Card</span>
              <Badge variant={getTwitterTitle() && getTwitterDescription() ? "default" : "secondary"}>
                {getTwitterTitle() && getTwitterDescription() ? "✓" : "○"}
              </Badge>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}