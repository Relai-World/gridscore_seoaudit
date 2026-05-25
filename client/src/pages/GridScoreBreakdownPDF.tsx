import { useState } from 'react';
import { motion } from 'framer-motion';
import { Download, FileText, ArrowLeft, CheckCircle, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Container from '@/components/ui/container';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Link } from 'wouter';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
  }
}

export default function GridScoreBreakdownPDF() {
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const addHeaderFooter = (doc: jsPDF, pageNumber: number, totalPages: number) => {
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const headerHeight = 25;
    const footerHeight = 20;
    
    doc.setFillColor(51, 80, 163);
    doc.rect(0, 0, pageWidth, headerHeight, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('RELAI', 15, 16);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('GRID Score - Complete Breakdown', 50, 16);
    
    const footerStartY = pageHeight - footerHeight;
    doc.setFillColor(248, 248, 248);
    doc.rect(0, footerStartY, pageWidth, footerHeight, 'F');
    
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.5);
    doc.line(0, footerStartY, pageWidth, footerStartY);
    
    doc.setTextColor(80, 80, 80);
    doc.setFontSize(8);
    doc.text(`Page ${pageNumber} of ${totalPages}`, pageWidth - 30, footerStartY + 12);
    doc.text('Relai Technologies Pvt. Ltd. | connect@relai.world | www.relai.world', 15, footerStartY + 12);
    
    doc.setTextColor(0, 0, 0);
  };

  const generatePDF = async () => {
    setIsGenerating(true);
    try {
      const doc = new jsPDF('portrait', 'mm', 'a4');
      const pageWidth = doc.internal.pageSize.width;
      const marginLeft = 15;
      const marginRight = 15;
      let yPosition = 35;

      addHeaderFooter(doc, 1, 5);

      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 80, 163);
      doc.text('GRID Score Complete Breakdown', marginLeft, yPosition);
      yPosition += 8;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(80, 80, 80);
      doc.text('Genuine Real-estate Index by Data', marginLeft, yPosition);
      yPosition += 5;
      doc.setFontSize(9);
      doc.text(`Generated on ${new Date().toLocaleDateString('en-IN')}`, marginLeft, yPosition);
      yPosition += 12;

      doc.setFillColor(240, 245, 255);
      doc.roundedRect(marginLeft, yPosition, pageWidth - marginLeft - marginRight, 25, 3, 3, 'F');
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 80, 163);
      doc.text('Total Maximum Score: 12.0 points (Normalized to 10-point scale)', marginLeft + 5, yPosition + 10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);
      doc.text('9 Scoring Components | Data-driven evaluation for property investment decisions', marginLeft + 5, yPosition + 18);
      yPosition += 35;

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 80, 163);
      doc.text('Score Components Overview', marginLeft, yPosition);
      yPosition += 8;

      doc.autoTable({
        startY: yPosition,
        head: [['Component', 'Max Points', 'What It Measures']],
        body: [
          ['Commute Score', '1.5', 'Hospitals, Schools, Restaurants, HITEC City travel, ORR access'],
          ['AQI Score', '0.5', 'Air Quality Index based on location'],
          ['Water Score', '0.5', 'Water availability based on area development'],
          ['Developer Reputation', '2.0', 'Builder brand tier + Google ratings'],
          ['Price Competitiveness', '2.0', 'Price vs area benchmarks'],
          ['Investment Score', '2.0', 'Growth potential, connectivity, amenities'],
          ['Construction & Amenities', '1.5', 'Fixed score for construction quality'],
          ['Customer Feedback', '1.0', 'Fixed score for customer reviews'],
          ['Property Living Experience', '1.0', 'Ceiling height, carpet area, density, open space'],
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [51, 80, 163], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 255] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 45, fontStyle: 'bold' },
          1: { cellWidth: 25, halign: 'center' },
          2: { cellWidth: 110 },
        },
      });

      yPosition = (doc as any).lastAutoTable.finalY + 15;

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 80, 163);
      doc.text('1. COMMUTE SCORE (Max: 1.5 pts)', marginLeft, yPosition);
      yPosition += 8;

      doc.autoTable({
        startY: yPosition,
        head: [['Factor', 'Criteria', 'Points']],
        body: [
          ['Hospitals', 'At least 1 hospital with 4+ star rating within 3km', '+0.2'],
          ['Schools', 'At least 1 school with 4+ star rating within 3km', '+0.2'],
          ['Restaurants', 'At least 1 restaurant with 4+ star rating within 3km', '+0.2'],
          ['HITEC City Travel', 'Travel time less than 40 minutes', '+0.6'],
          ['ORR Access', 'Outer Ring Road access within 10km', '+0.3'],
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [76, 175, 80], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 255, 245] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 35, fontStyle: 'bold' },
          1: { cellWidth: 115 },
          2: { cellWidth: 30, halign: 'center' },
        },
      });

      yPosition = (doc as any).lastAutoTable.finalY + 12;

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 80, 163);
      doc.text('2. AQI SCORE (Max: 0.5 pts)', marginLeft, yPosition);
      yPosition += 8;

      doc.autoTable({
        startY: yPosition,
        head: [['Area Type', 'Locations', 'Points']],
        body: [
          ['Good Air Quality', 'Gachibowli, Madhapur, Kondapur, Jubilee Hills, Banjara Hills', '0.5'],
          ['Moderate', 'All other areas', '0.25'],
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [33, 150, 243], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [240, 248, 255] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 40, fontStyle: 'bold' },
          1: { cellWidth: 110 },
          2: { cellWidth: 30, halign: 'center' },
        },
      });

      yPosition = (doc as any).lastAutoTable.finalY + 12;

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 80, 163);
      doc.text('3. WATER SCORE (Max: 0.5 pts)', marginLeft, yPosition);
      yPosition += 8;

      doc.autoTable({
        startY: yPosition,
        head: [['Category', 'Locations', 'Points']],
        body: [
          ['Excellent Supply', 'Gachibowli, Madhapur, Kondapur, Hitech City', '0.5'],
          ['Good Supply', 'Miyapur, Kukatpally, Begumpet, Secunderabad', '0.25'],
          ['Standard', 'All other areas', '0.25'],
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [0, 188, 212], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [240, 255, 255] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 40, fontStyle: 'bold' },
          1: { cellWidth: 110 },
          2: { cellWidth: 30, halign: 'center' },
        },
      });

      doc.addPage();
      addHeaderFooter(doc, 2, 5);
      yPosition = 35;

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 80, 163);
      doc.text('4. DEVELOPER REPUTATION SCORE (Max: 2.0 pts)', marginLeft, yPosition);
      yPosition += 10;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('Builder Tier Points:', marginLeft, yPosition);
      yPosition += 6;

      doc.autoTable({
        startY: yPosition,
        head: [['Tier', 'Builders', 'Points']],
        body: [
          ['Premium', 'Prestige, Brigade, Sobha, Godrej, DLF, Tata, Mahindra, Aparna, My Home', '+1.5'],
          ['Good', 'Sumadhura, Ramky, Vasavi, Honer, Janapriya', '+1.0'],
          ['Other', 'All other builders', '+0.5'],
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [156, 39, 176], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [250, 245, 255] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 30, fontStyle: 'bold' },
          1: { cellWidth: 120 },
          2: { cellWidth: 30, halign: 'center' },
        },
      });

      yPosition = (doc as any).lastAutoTable.finalY + 10;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('Google Ratings Bonus:', marginLeft, yPosition);
      yPosition += 6;

      doc.autoTable({
        startY: yPosition,
        head: [['Criteria', 'Points']],
        body: [
          ['Rating 4.5+ with 100+ reviews', '+0.5'],
          ['Rating 4.0+ with 50+ reviews', '+0.3'],
          ['Rating 3.5+', '+0.2'],
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [156, 39, 176], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [250, 245, 255] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 130 },
          1: { cellWidth: 50, halign: 'center' },
        },
      });

      yPosition = (doc as any).lastAutoTable.finalY + 15;

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 80, 163);
      doc.text('5. PRICE COMPETITIVENESS SCORE (Max: 2.0 pts)', marginLeft, yPosition);
      yPosition += 10;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('Area Benchmarks (per sq.ft):', marginLeft, yPosition);
      yPosition += 6;

      doc.autoTable({
        startY: yPosition,
        head: [['Area', 'Benchmark Price']],
        body: [
          ['Gachibowli', 'Rs 8,000'],
          ['Madhapur', 'Rs 7,500'],
          ['Kondapur', 'Rs 7,000'],
          ['Miyapur', 'Rs 5,500'],
          ['Kukatpally', 'Rs 5,000'],
          ['Nizampet', 'Rs 4,500'],
          ['Bachupally', 'Rs 4,000'],
          ['Isnapur', 'Rs 4,000'],
          ['Default (Other Areas)', 'Rs 5,000'],
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 2 },
        headStyles: { fillColor: [255, 152, 0], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [255, 250, 240] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 90, fontStyle: 'bold' },
          1: { cellWidth: 90, halign: 'center' },
        },
      });

      yPosition = (doc as any).lastAutoTable.finalY + 8;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('Scoring Based on Price vs Benchmark:', marginLeft, yPosition);
      yPosition += 6;

      doc.autoTable({
        startY: yPosition,
        head: [['Price vs Benchmark', 'Points']],
        body: [
          ['20%+ below benchmark', '2.0'],
          ['At or below benchmark', '1.5'],
          ['Within 20% above benchmark', '1.0'],
          ['More than 20% above benchmark', '0.5'],
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [255, 152, 0], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [255, 250, 240] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 130 },
          1: { cellWidth: 50, halign: 'center' },
        },
      });

      doc.addPage();
      addHeaderFooter(doc, 3, 5);
      yPosition = 35;

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 80, 163);
      doc.text('6. INVESTMENT SCORE (Max: 2.0 pts)', marginLeft, yPosition);
      yPosition += 10;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('Connectivity Score:', marginLeft, yPosition);
      yPosition += 6;

      doc.autoTable({
        startY: yPosition,
        head: [['Connectivity Rating', 'Points']],
        body: [
          ['80+', '+0.8'],
          ['60-79', '+0.6'],
          ['40-59', '+0.4'],
          ['Below 40', '+0.2'],
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [103, 58, 183], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 240, 255] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 130 },
          1: { cellWidth: 50, halign: 'center' },
        },
      });

      yPosition = (doc as any).lastAutoTable.finalY + 8;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('Amenities Score:', marginLeft, yPosition);
      yPosition += 6;

      doc.autoTable({
        startY: yPosition,
        head: [['Amenities Rating', 'Points']],
        body: [
          ['80+', '+0.6'],
          ['60-79', '+0.4'],
          ['Below 60', '+0.2'],
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [103, 58, 183], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 240, 255] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 130 },
          1: { cellWidth: 50, halign: 'center' },
        },
      });

      yPosition = (doc as any).lastAutoTable.finalY + 8;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('Growth Area Bonus:', marginLeft, yPosition);
      yPosition += 6;

      doc.autoTable({
        startY: yPosition,
        head: [['Category', 'Areas', 'Points']],
        body: [
          ['High Growth', 'Gachibowli, Madhapur, Kondapur, Financial District, Narsingi, Kollur, Tellapur, Neopolis, Kokapet, Velimela, Mokila, Gandipet', '+0.6'],
          ['Emerging', 'Bachupally, Nizampet, Kompally', '+0.4'],
          ['Other', 'All other areas', '+0.2'],
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [103, 58, 183], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 240, 255] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 30, fontStyle: 'bold' },
          1: { cellWidth: 120 },
          2: { cellWidth: 30, halign: 'center' },
        },
      });

      yPosition = (doc as any).lastAutoTable.finalY + 15;

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 80, 163);
      doc.text('7. CONSTRUCTION & AMENITIES SCORE (Fixed: 1.5 pts)', marginLeft, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);
      doc.text('Constant score applied to all properties for construction quality assessment.', marginLeft, yPosition);
      yPosition += 15;

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 80, 163);
      doc.text('8. CUSTOMER FEEDBACK SCORE (Fixed: 1.0 pts)', marginLeft, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);
      doc.text('Constant score applied to all properties based on customer review aggregation.', marginLeft, yPosition);

      doc.addPage();
      addHeaderFooter(doc, 4, 5);
      yPosition = 35;

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 80, 163);
      doc.text('9. PROPERTY LIVING EXPERIENCE SCORE (Max: 1.0 pts)', marginLeft, yPosition);
      yPosition += 12;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('A. Ceiling Height (Max: 0.2 pts)', marginLeft, yPosition);
      yPosition += 6;

      doc.autoTable({
        startY: yPosition,
        head: [['Height', 'Points']],
        body: [
          ['9.8+ feet', '0.2'],
          ['9.0 - 9.7 feet', '0.1'],
          ['Below 9 feet', '0.0'],
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [233, 30, 99], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [255, 245, 248] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 130 },
          1: { cellWidth: 50, halign: 'center' },
        },
      });

      yPosition = (doc as any).lastAutoTable.finalY + 10;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('B. Carpet Area Ratio (Max: 0.2 pts)', marginLeft, yPosition);
      yPosition += 6;

      doc.autoTable({
        startY: yPosition,
        head: [['Salable to Carpet %', 'Points']],
        body: [
          ['70%+', '0.2'],
          ['60% - 69%', '0.1'],
          ['Below 60%', '0.0'],
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [233, 30, 99], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [255, 245, 248] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 130 },
          1: { cellWidth: 50, halign: 'center' },
        },
      });

      yPosition = (doc as any).lastAutoTable.finalY + 10;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('C. Ground Vehicle Movement (Max: 0.2 pts)', marginLeft, yPosition);
      yPosition += 6;

      doc.autoTable({
        startY: yPosition,
        head: [['Vehicle Movement', 'Points']],
        body: [
          ['No (vehicle-free ground)', '0.2'],
          ['Partial', '0.15'],
          ['Yes (vehicles allowed)', '0.1'],
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [233, 30, 99], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [255, 245, 248] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 130 },
          1: { cellWidth: 50, halign: 'center' },
        },
      });

      yPosition = (doc as any).lastAutoTable.finalY + 10;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('D. Open Space Ratio (Max: 0.2 pts)', marginLeft, yPosition);
      yPosition += 6;

      doc.autoTable({
        startY: yPosition,
        head: [['Land Area', 'Required Open Space %', 'Full Points', 'Partial']],
        body: [
          ['Below 5 acres', '30%+', '0.2', '0.1'],
          ['5-10 acres', '70%+', '0.2', '0.1'],
          ['10-20 acres', '75%+', '0.2', '0.1'],
          ['20+ acres', '78%+', '0.2', '0.1'],
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [233, 30, 99], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [255, 245, 248] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 40, fontStyle: 'bold' },
          1: { cellWidth: 60 },
          2: { cellWidth: 40, halign: 'center' },
          3: { cellWidth: 40, halign: 'center' },
        },
      });

      doc.addPage();
      addHeaderFooter(doc, 5, 5);
      yPosition = 35;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('E. Density (Max: 0.2 pts) - Units per acre of land', marginLeft, yPosition);
      yPosition += 6;

      doc.autoTable({
        startY: yPosition,
        head: [['Land Area', 'Low Density (Full)', 'Medium Density (Partial)', 'High Density']],
        body: [
          ['Below 5 acres', '<100 units/acre = 0.2', '100-120 = 0.1', '120+ = 0.0'],
          ['5-10 acres', '<120 units/acre = 0.2', '120-150 = 0.1', '150+ = 0.0'],
          ['10-20 acres', '<140 units/acre = 0.2', '140-180 = 0.1', '180+ = 0.0'],
          ['20+ acres', '<150 units/acre = 0.2', '150-190 = 0.1', '190+ = 0.0'],
        ],
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [233, 30, 99], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [255, 245, 248] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 35, fontStyle: 'bold' },
          1: { cellWidth: 50 },
          2: { cellWidth: 50 },
          3: { cellWidth: 45 },
        },
      });

      yPosition = (doc as any).lastAutoTable.finalY + 20;

      doc.setFillColor(51, 80, 163);
      doc.roundedRect(marginLeft, yPosition, pageWidth - marginLeft - marginRight, 35, 3, 3, 'F');
      
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255, 255, 255);
      doc.text('FINAL SCORE CALCULATION', marginLeft + 5, yPosition + 12);
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('Total Raw Score = Sum of all 9 components (Max: 12.0 points)', marginLeft + 5, yPosition + 22);
      doc.text('Final GRID Score = (Total Raw Score / 12) x 10 (Normalized to 10-point scale)', marginLeft + 5, yPosition + 30);

      yPosition += 50;

      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 80, 163);
      doc.text('Score Interpretation Guide', marginLeft, yPosition);
      yPosition += 8;

      doc.autoTable({
        startY: yPosition,
        head: [['Score Range', 'Rating', 'Recommendation']],
        body: [
          ['8.0 - 10.0', 'Excellent', 'Highly recommended for investment'],
          ['6.5 - 7.9', 'Good', 'Worth considering with due diligence'],
          ['5.0 - 6.4', 'Average', 'Proceed with caution, verify details'],
          ['Below 5.0', 'Below Average', 'Not recommended without thorough review'],
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 4 },
        headStyles: { fillColor: [51, 80, 163], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 255] },
        margin: { left: marginLeft, right: marginRight },
        columnStyles: {
          0: { cellWidth: 40, halign: 'center', fontStyle: 'bold' },
          1: { cellWidth: 40, halign: 'center' },
          2: { cellWidth: 100 },
        },
      });

      yPosition = (doc as any).lastAutoTable.finalY + 15;

      doc.setFillColor(255, 243, 224);
      doc.roundedRect(marginLeft, yPosition, pageWidth - marginLeft - marginRight, 30, 3, 3, 'F');
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(230, 126, 34);
      doc.text('Disclaimer:', marginLeft + 5, yPosition + 10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(80, 80, 80);
      const disclaimerText = 'The GRID Score is a data-driven evaluation tool and should be used as one of many factors in your investment decision. Always conduct thorough due diligence and consult with property experts before making any investment.';
      const splitDisclaimer = doc.splitTextToSize(disclaimerText, pageWidth - marginLeft - marginRight - 10);
      doc.text(splitDisclaimer, marginLeft + 5, yPosition + 17);

      const fileName = `GRID_Score_Breakdown_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);

      toast({
        title: "PDF Generated Successfully!",
        description: `Your GRID Score breakdown has been downloaded.`,
      });
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast({
        title: "Error Generating PDF",
        description: "There was an error generating your PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Container className="pt-20 pb-12 px-4 md:px-6">
      <div className="mb-6">
        <Link href="/" className="inline-flex items-center text-blue-600 hover:text-blue-800 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Link>
      </div>

      <div className="bg-gradient-to-r from-[#3350a3] via-[#4a6cb7] to-[#5570c7] rounded-2xl p-6 md:p-10 mb-8 text-white shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-4xl font-bold mb-2" data-testid="text-page-title">GRID Score Breakdown</h1>
            <p className="text-blue-100 text-sm md:text-lg">Genuine Real-estate Index by Data - Complete Scoring Methodology</p>
          </div>
          <Button
            onClick={generatePDF}
            disabled={isGenerating}
            size="lg"
            className="bg-white text-blue-600 hover:bg-blue-50 font-semibold shadow-lg"
            data-testid="button-download-pdf"
          >
            {isGenerating ? (
              <motion.div
                className="flex items-center gap-2"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              >
                <FileText className="h-5 w-5" />
                Generating...
              </motion.div>
            ) : (
              <>
                <Download className="h-5 w-5 mr-2" />
                Download PDF
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card className="bg-gradient-to-br from-blue-50 to-white border-blue-200">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">12.0</div>
              <div className="text-sm text-gray-600">Total Raw Points</div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-green-50 to-white border-green-200">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600">9</div>
              <div className="text-sm text-gray-600">Scoring Components</div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-purple-50 to-white border-purple-200">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600">10</div>
              <div className="text-sm text-gray-600">Normalized Scale</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="h-5 w-5 text-blue-600" />
            Score Components Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-blue-50">
                  <th className="text-left p-3 font-semibold">Component</th>
                  <th className="text-center p-3 font-semibold">Max Points</th>
                  <th className="text-left p-3 font-semibold">What It Measures</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { name: 'Commute Score', points: '1.5', desc: 'Hospitals, Schools, Restaurants, HITEC City travel, ORR access' },
                  { name: 'AQI Score', points: '0.5', desc: 'Air Quality Index based on location' },
                  { name: 'Water Score', points: '0.5', desc: 'Water availability based on area development' },
                  { name: 'Developer Reputation', points: '2.0', desc: 'Builder brand tier + Google ratings' },
                  { name: 'Price Competitiveness', points: '2.0', desc: 'Price vs area benchmarks' },
                  { name: 'Investment Score', points: '2.0', desc: 'Growth potential, connectivity, amenities' },
                  { name: 'Construction & Amenities', points: '1.5', desc: 'Fixed score for construction quality' },
                  { name: 'Customer Feedback', points: '1.0', desc: 'Fixed score for customer reviews' },
                  { name: 'Property Living Experience', points: '1.0', desc: 'Ceiling height, carpet area, density, open space' },
                ].map((item, index) => (
                  <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="p-3 font-medium">{item.name}</td>
                    <td className="p-3 text-center">
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                        {item.points}
                      </Badge>
                    </td>
                    <td className="p-3 text-gray-600">{item.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-green-700 flex items-center gap-2">
              <CheckCircle className="h-5 w-5" />
              Score Interpretation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                <span className="font-semibold text-green-800">8.0 - 10.0</span>
                <span className="text-green-700">Excellent - Highly Recommended</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                <span className="font-semibold text-blue-800">6.5 - 7.9</span>
                <span className="text-blue-700">Good - Worth Considering</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                <span className="font-semibold text-yellow-800">5.0 - 6.4</span>
                <span className="text-yellow-700">Average - Proceed with Caution</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                <span className="font-semibold text-red-800">Below 5.0</span>
                <span className="text-red-700">Below Average - Review Carefully</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-blue-700">Download Options</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-gray-600 text-sm">
                Download the complete GRID Score breakdown as a PDF document. This includes all scoring criteria, thresholds, and calculation methodology.
              </p>
              <Button
                onClick={generatePDF}
                disabled={isGenerating}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                size="lg"
                data-testid="button-download-pdf-alt"
              >
                {isGenerating ? (
                  <motion.div
                    className="flex items-center gap-2"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  >
                    <FileText className="h-5 w-5" />
                    Generating PDF...
                  </motion.div>
                ) : (
                  <>
                    <Download className="h-5 w-5 mr-2" />
                    Download Complete Breakdown (PDF)
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </Container>
  );
}
