import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Container from "@/components/ui/container";
import {
  Calculator,
  Home,
  IndianRupee,
  Calendar,
  TrendingUp,
  AlertCircle,
  Building,
} from "lucide-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";

interface FormData {
  monthlyIncome: string;
  existingEMI: string;
  interestRate: string;
  tenure: string;
  age: string;
  downPayment: string;
  propertyValue: string;
}

interface Result {
  eligible: boolean;
  message?: string;
  eligibleAmount?: number;
  emi?: number;
  totalPayment?: number;
  totalInterest?: number;
  availableEMI?: number;
  actualTenure?: number;
  foirPercentage?: string;
  limitedByProperty?: boolean;
  limitedByAge?: boolean;
}

export default function LoanCalculatorPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  
  useEffect(() => {
    document.title = "Home Loan Eligibility Calculator – Plan Your Property Purchase | Relai";

    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', 'Calculate your home loan eligibility with Relai\'s calculator based on 60% FOIR. Plan your budget smartly and explore loan options tailored for property buyers.');
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = 'Calculate your home loan eligibility with Relai\'s calculator based on 60% FOIR. Plan your budget smartly and explore loan options tailored for property buyers.';
      document.getElementsByTagName('head')[0].appendChild(meta);
    }

    return () => {
      document.title = "Genuine, Smarter, and End to End Real Estate Services in Hyderabad";
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute('content', 'Discover smarter real estate with Relai. Buy RERA verified properties with expert real estate guidance—all in one place');
      }
    };
  }, []);

  const [formData, setFormData] = useState<FormData>({
    monthlyIncome: '',
    existingEMI: '',
    interestRate: '',
    tenure: '',
    age: '',
    downPayment: '',
    propertyValue: ''
  });

  const [result, setResult] = useState<Result | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const calculateLoanEligibility = () => {
    const income = parseFloat(formData.monthlyIncome);
    const existingEMI = parseFloat(formData.existingEMI) || 0;
    const rate = parseFloat(formData.interestRate);
    const tenureYears = parseFloat(formData.tenure);
    const age = parseFloat(formData.age);
    const downPayment = parseFloat(formData.downPayment) || 0;
    const propertyValue = parseFloat(formData.propertyValue) || 0;

    if (!income || !rate || !tenureYears || !age) {
      toast({
        title: "Missing Information",
        description: "Please fill all required fields",
        variant: "destructive"
      });
      return;
    }

    const maxTotalEMI = income * 0.60;
    const availableEMI = maxTotalEMI - existingEMI;

    if (availableEMI <= 0) {
      setResult({
        eligible: false,
        message: 'Your existing EMIs exceed 60% of your income. No additional loan eligibility.'
      });
      return;
    }

    const maxTenureByAge = (60 - age);
    const actualTenure = Math.min(tenureYears, maxTenureByAge);
    const tenureMonths = actualTenure * 12;

    const monthlyRate = rate / (12 * 100);
    const denominator = monthlyRate * Math.pow(1 + monthlyRate, tenureMonths);
    const numerator = Math.pow(1 + monthlyRate, tenureMonths) - 1;
    
    const eligibleLoanAmount = availableEMI * (numerator / denominator);

    let maxLoanByProperty = Infinity;
    if (propertyValue > 0) {
      maxLoanByProperty = (propertyValue - downPayment) * 0.80;
    }

    const finalEligibleAmount = Math.min(eligibleLoanAmount, maxLoanByProperty);

    const actualEMI = finalEligibleAmount * denominator / numerator;

    const totalPayment = actualEMI * tenureMonths;
    const totalInterest = totalPayment - finalEligibleAmount;

    const foirPercentage = ((existingEMI + actualEMI) / income) * 100;

    setResult({
      eligible: true,
      eligibleAmount: Math.round(finalEligibleAmount),
      emi: Math.round(actualEMI),
      totalPayment: Math.round(totalPayment),
      totalInterest: Math.round(totalInterest),
      availableEMI: Math.round(availableEMI),
      actualTenure: actualTenure,
      foirPercentage: foirPercentage.toFixed(2),
      limitedByProperty: eligibleLoanAmount > maxLoanByProperty,
      limitedByAge: tenureYears > maxTenureByAge
    });
  };

  const formatCurrency = (amount: number) => {
    return amount.toLocaleString('en-IN');
  };

  return (
    <div className="pt-24 pb-20">
      <Container>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12 text-center"
        >
          <div className="mb-8 flex justify-center">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.6 }}
              className="rounded-full bg-[#3250aa] bg-opacity-10 p-5"
            >
              <Calculator className="h-12 w-12 text-[#3250aa]" />
            </motion.div>
          </div>

          <h1 className="text-3xl md:text-4xl font-bold mb-4">
            Home Loan Eligibility Calculator
          </h1>
          <p className="text-gray-600 max-w-3xl mx-auto mb-8">
            Calculate your home loan eligibility based on 60% FOIR (Fixed Obligation to Income Ratio). 
            Find out how much loan you can get approved for.
          </p>
        </motion.div>

        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Card className="shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-[#3250aa] to-[#4060ba] p-6 text-white">
                <div className="flex items-center gap-3">
                  <Home className="w-8 h-8" />
                  <h2 className="text-2xl font-bold">Loan Eligibility Calculator</h2>
                </div>
                <p className="mt-2 text-blue-100">Calculate your home loan eligibility based on 60% FOIR</p>
              </div>

              <CardContent className="p-6">
                <div className="grid md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Net Monthly Income (₹) *
                    </label>
                    <Input
                      type="number"
                      name="monthlyIncome"
                      value={formData.monthlyIncome}
                      onChange={handleInputChange}
                      className="w-full"
                      placeholder="e.g., 80000"
                      data-testid="input-monthly-income"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Existing Monthly EMIs (₹)
                    </label>
                    <Input
                      type="number"
                      name="existingEMI"
                      value={formData.existingEMI}
                      onChange={handleInputChange}
                      className="w-full"
                      placeholder="e.g., 10000"
                      data-testid="input-existing-emi"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Interest Rate (% per annum) *
                    </label>
                    <Input
                      type="number"
                      name="interestRate"
                      value={formData.interestRate}
                      onChange={handleInputChange}
                      step="0.1"
                      className="w-full"
                      placeholder="e.g., 8.5"
                      data-testid="input-interest-rate"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Loan Tenure (Years) *
                    </label>
                    <Input
                      type="number"
                      name="tenure"
                      value={formData.tenure}
                      onChange={handleInputChange}
                      className="w-full"
                      placeholder="e.g., 20"
                      data-testid="input-tenure"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Your Current Age (Years) *
                    </label>
                    <Input
                      type="number"
                      name="age"
                      value={formData.age}
                      onChange={handleInputChange}
                      className="w-full"
                      placeholder="e.g., 30"
                      data-testid="input-age"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Property Value (₹)
                    </label>
                    <Input
                      type="number"
                      name="propertyValue"
                      value={formData.propertyValue}
                      onChange={handleInputChange}
                      className="w-full"
                      placeholder="e.g., 5000000"
                      data-testid="input-property-value"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Down Payment (₹)
                    </label>
                    <Input
                      type="number"
                      name="downPayment"
                      value={formData.downPayment}
                      onChange={handleInputChange}
                      className="w-full"
                      placeholder="e.g., 500000"
                      data-testid="input-down-payment"
                    />
                  </div>
                </div>

                <Button
                  onClick={calculateLoanEligibility}
                  className="w-full bg-gradient-to-r from-[#3250aa] to-[#4060ba] hover:from-[#284080] hover:to-[#3250aa] text-white py-6 text-lg"
                  data-testid="button-calculate"
                >
                  Calculate Eligibility
                </Button>

                {result && (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="mt-8"
                  >
                    {result.eligible ? (
                      <div className="space-y-4">
                        <div className="bg-green-50 border-2 border-green-200 rounded-xl p-6">
                          <div className="flex items-center gap-2 mb-4">
                            <IndianRupee className="w-6 h-6 text-green-600" />
                            <h3 className="text-2xl font-bold text-green-800">You are Eligible!</h3>
                          </div>
                          <div className="text-4xl font-bold text-green-600 mb-2" data-testid="text-eligible-amount">
                            ₹{formatCurrency(result.eligibleAmount!)}
                          </div>
                          <p className="text-green-700">Maximum Loan Amount</p>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
                            <div className="flex items-center gap-2 mb-2">
                              <Calendar className="w-5 h-5 text-blue-600" />
                              <h4 className="font-semibold text-blue-800">Monthly EMI</h4>
                            </div>
                            <p className="text-2xl font-bold text-blue-600" data-testid="text-emi">
                              ₹{formatCurrency(result.emi!)}
                            </p>
                            <p className="text-sm text-blue-700 mt-1">For {result.actualTenure} years</p>
                          </div>

                          <div className="bg-purple-50 border-2 border-purple-200 rounded-xl p-4">
                            <div className="flex items-center gap-2 mb-2">
                              <TrendingUp className="w-5 h-5 text-purple-600" />
                              <h4 className="font-semibold text-purple-800">FOIR</h4>
                            </div>
                            <p className="text-2xl font-bold text-purple-600" data-testid="text-foir">
                              {result.foirPercentage}%
                            </p>
                            <p className="text-sm text-purple-700 mt-1">Of your monthly income</p>
                          </div>

                          <div className="bg-orange-50 border-2 border-orange-200 rounded-xl p-4">
                            <h4 className="font-semibold text-orange-800 mb-2">Total Interest</h4>
                            <p className="text-2xl font-bold text-orange-600" data-testid="text-total-interest">
                              ₹{formatCurrency(result.totalInterest!)}
                            </p>
                          </div>

                          <div className="bg-indigo-50 border-2 border-indigo-200 rounded-xl p-4">
                            <h4 className="font-semibold text-indigo-800 mb-2">Total Payment</h4>
                            <p className="text-2xl font-bold text-indigo-600" data-testid="text-total-payment">
                              ₹{formatCurrency(result.totalPayment!)}
                            </p>
                          </div>
                        </div>

                        {(result.limitedByProperty || result.limitedByAge) && (
                          <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4">
                            <div className="flex items-start gap-2">
                              <AlertCircle className="w-5 h-5 text-yellow-600 mt-1 flex-shrink-0" />
                              <div>
                                <h4 className="font-semibold text-yellow-800 mb-1">Important Notes:</h4>
                                {result.limitedByProperty && (
                                  <p className="text-sm text-yellow-700">• Loan amount limited by 80% LTV of property value</p>
                                )}
                                {result.limitedByAge && (
                                  <p className="text-sm text-yellow-700">• Tenure adjusted to {result.actualTenure} years based on your age (retirement at 60)</p>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        <Button
                          variant="outline"
                          className="w-full mt-4"
                          onClick={() => navigate("/properties-hyderabad")}
                          data-testid="button-explore-properties"
                        >
                          <Building className="mr-2 h-4 w-4" />
                          Explore Properties Within Your Budget
                        </Button>
                      </div>
                    ) : (
                      <div className="bg-red-50 border-2 border-red-200 rounded-xl p-6">
                        <div className="flex items-center gap-2 mb-2">
                          <AlertCircle className="w-6 h-6 text-red-600" />
                          <h3 className="text-xl font-bold text-red-800">Not Eligible</h3>
                        </div>
                        <p className="text-red-700">{result.message}</p>
                      </div>
                    )}
                  </motion.div>
                )}

                <div className="mt-8 bg-gray-50 border-2 border-gray-200 rounded-xl p-4">
                  <h3 className="font-semibold text-gray-800 mb-2">How it works:</h3>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• Maximum 60% of your monthly income can go towards total EMIs (FOIR)</li>
                    <li>• Your existing EMIs are deducted from this 60% limit</li>
                    <li>• Maximum loan tenure is calculated until retirement age (60 years)</li>
                    <li>• Banks typically finance up to 80% of property value (LTV ratio)</li>
                    <li>• Interest rate and tenure determine your monthly EMI</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </Container>
    </div>
  );
}
