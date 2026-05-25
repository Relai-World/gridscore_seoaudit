import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar, Clock, User, Phone, Mail, Shield } from "lucide-react";
import { submitToZoho, FORM_TYPES } from '@/utils/zohoIntegration';
import { useRecaptcha } from '@/hooks/useRecaptcha';
import {
  COUNTRY_CODES,
  nameSchema,
  emailSchema,
  phoneSchema,
  formatPhoneNumber,
} from '@/utils/validation';

// Maximum phone digits by country code
const PHONE_MAX_LENGTH: Record<string, number> = {
  '+91': 10, '+1': 10, '+44': 10, '+971': 9, '+965': 8,
  '+966': 9, '+974': 8, '+973': 8, '+968': 8, '+60': 10,
  '+65': 8, '+86': 11, '+81': 11, '+82': 9, '+61': 9,
  '+64': 9, '+49': 12, '+33': 9, '+39': 10, '+34': 9,
  '+7': 10, '+55': 11, '+52': 10, '+27': 9,
};

interface PropertyVisitFormProps {
  isOpen: boolean;
  onClose: () => void;
  propertyName?: string;
}

type FormErrors = {
  name: string;
  phone: string;
  email: string;
  date: string;
  recaptcha: string;
};

const EMPTY_ERRORS: FormErrors = { name: '', phone: '', email: '', date: '', recaptcha: '' };
const TODAY = new Date().toISOString().split('T')[0];

export default function PropertyVisitForm({
  isOpen,
  onClose,
  propertyName,
}: PropertyVisitFormProps) {
  const [formData, setFormData] = useState({
    name: "",
    phone: { countryCode: "+91", phoneNumber: "" },
    email: "",
    sessionDate: "",
    sessionTime: "10:00",
  });
  const [errors, setErrors] = useState<FormErrors>(EMPTY_ERRORS);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { renderRecaptcha, destroyWidget, isRecaptchaVerified, recaptchaToken, isConfigured } =
    useRecaptcha();

  // Render / destroy reCAPTCHA with modal lifecycle
  useEffect(() => {
    if (isOpen && isConfigured) {
      const t = setTimeout(() => renderRecaptcha('property-visit-recaptcha-container'), 150);
      return () => clearTimeout(t);
    } else if (!isOpen) {
      destroyWidget();
      setErrors(EMPTY_ERRORS);
      setFormData({ name: "", phone: { countryCode: "+91", phoneNumber: "" }, email: "", sessionDate: "", sessionTime: "10:00" });
    }
  }, [isOpen, isConfigured, renderRecaptcha, destroyWidget]);

  // --- Field validators (return error string or '') ---
  const validateName = (v: string) => {
    const r = nameSchema.safeParse(v.trim());
    return r.success ? '' : r.error.errors[0].message;
  };

  const validateEmail = (v: string) => {
    const r = emailSchema.safeParse(v.trim());
    return r.success ? '' : r.error.errors[0].message;
  };

  const validatePhone = (phone: typeof formData.phone) => {
    const r = phoneSchema.safeParse(phone);
    return r.success ? '' : r.error.errors[0].message;
  };

  const validateDate = (v: string) => {
    if (!v) return 'Please select a visit date';
    if (v < TODAY) return 'Visit date cannot be in the past';
    return '';
  };

  // Clear individual error as user edits that field
  const clearError = (field: keyof FormErrors) =>
    setErrors(prev => ({ ...prev, [field]: '' }));

  // Run all validations and return true if form is clean
  const validateAll = (): boolean => {
    const next: FormErrors = {
      name: validateName(formData.name),
      email: validateEmail(formData.email),
      phone: validatePhone(formData.phone),
      date: validateDate(formData.sessionDate),
      recaptcha: isConfigured && !isRecaptchaVerified
        ? 'Please complete the security verification'
        : '',
    };
    setErrors(next);
    return Object.values(next).every(e => e === '');
  };

  const handleSubmit = async (e?: React.MouseEvent | React.FormEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (!validateAll()) return;

    setIsSubmitting(true);
    try {
      await submitToZoho(
        {
          ...formData,
          phone: formatPhoneNumber(formData.phone.countryCode, formData.phone.phoneNumber),
          propertyName,
          recaptchaToken,
        },
        FORM_TYPES.PROPERTY_VISIT,
      );
    } catch (err) {
      console.error('PropertyVisitForm submit error:', err);
    } finally {
      setIsSubmitting(false);
    }

    window.location.href = '/thank-you-schedulevisit';
  };

  const handleClose = () => { destroyWidget(); onClose(); };

  const maxPhone = PHONE_MAX_LENGTH[formData.phone.countryCode] ?? 15;

  const timeOptions = [
    '09:00','09:30','10:00','10:30','11:00','11:30',
    '12:00','12:30','13:00','13:30','14:00','14:30',
    '15:00','15:30','16:00','16:30','17:00','17:30',
    '18:00','18:30','19:00','19:30','20:00',
  ].map(t => {
    const h = parseInt(t.split(':')[0]);
    const m = t.split(':')[1];
    const label =
      h === 0 ? `12:${m} AM` :
      h < 12  ? `${h}:${m} AM` :
      h === 12 ? `12:${m} PM` :
                 `${h - 12}:${m} PM`;
    return { value: t, label };
  });

  const inputCls = (hasError: boolean) =>
    `w-full ${hasError ? 'border-red-500 focus-visible:ring-red-500' : ''}`;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px] max-w-[95vw] mx-4 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-gray-900">
            Schedule Property Visit
          </DialogTitle>
          <p className="text-sm text-gray-600 mt-1">
            Schedule a visit to explore this property with our expert guidance.
          </p>
        </DialogHeader>

        <div
          className="space-y-4"
          onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleSubmit(e))}
        >
          {/* Full Name */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <User className="h-4 w-4" />
              Full Name <span className="text-red-500">*</span>
            </Label>
            <Input
              type="text"
              inputMode="text"
              autoComplete="name"
              spellCheck={false}
              placeholder="Enter your full name"
              value={formData.name}
              onChange={e => {
                setFormData(p => ({ ...p, name: e.target.value }));
                clearError('name');
              }}
              className={inputCls(!!errors.name)}
            />
            {errors.name && <p className="text-red-500 text-xs">{errors.name}</p>}
          </div>

          {/* WhatsApp / Phone */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <Phone className="h-4 w-4" />
              WhatsApp Number <span className="text-red-500">*</span>
            </Label>
            <div className={`flex rounded-md border ${errors.phone ? 'border-red-500' : 'border-gray-300'} overflow-hidden focus-within:ring-2 ${errors.phone ? 'focus-within:ring-red-500' : 'focus-within:ring-blue-500'}`}>
              <select
                value={formData.phone.countryCode}
                onChange={e => {
                  setFormData(p => ({ ...p, phone: { ...p.phone, countryCode: e.target.value, phoneNumber: '' } }));
                  clearError('phone');
                }}
                className="bg-gray-50 border-r border-gray-300 px-2 py-2 text-sm focus:outline-none"
              >
                {COUNTRY_CODES.map(c => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.code}
                  </option>
                ))}
              </select>
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder={`${maxPhone} digit number`}
                maxLength={maxPhone}
                value={formData.phone.phoneNumber}
                onChange={e => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, maxPhone);
                  setFormData(p => ({ ...p, phone: { ...p.phone, phoneNumber: digits } }));
                  clearError('phone');
                }}
                className="flex-1 px-3 py-2 text-sm focus:outline-none bg-white"
              />
            </div>
            {errors.phone && <p className="text-red-500 text-xs">{errors.phone}</p>}
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <Mail className="h-4 w-4" />
              Email Address <span className="text-red-500">*</span>
            </Label>
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Enter your email address"
              value={formData.email}
              onChange={e => {
                setFormData(p => ({ ...p, email: e.target.value }));
                clearError('email');
              }}
              className={inputCls(!!errors.email)}
            />
            {errors.email && <p className="text-red-500 text-xs">{errors.email}</p>}
          </div>

          {/* Visit Date */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <Calendar className="h-4 w-4" />
              Visit Date <span className="text-red-500">*</span>
            </Label>
            <Input
              type="date"
              value={formData.sessionDate}
              min={TODAY}
              onChange={e => {
                setFormData(p => ({ ...p, sessionDate: e.target.value }));
                clearError('date');
              }}
              className={inputCls(!!errors.date)}
            />
            {errors.date && <p className="text-red-500 text-xs">{errors.date}</p>}
          </div>

          {/* Visit Time */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <Clock className="h-4 w-4" />
              Preferred Time
            </Label>
            <select
              value={formData.sessionTime}
              onChange={e => setFormData(p => ({ ...p, sessionTime: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {timeOptions.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* reCAPTCHA */}
          {isConfigured && (
            <div className="space-y-1.5">
              <Label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <Shield className="h-4 w-4" />
                Security Verification <span className="text-red-500">*</span>
              </Label>
              <div id="property-visit-recaptcha-container" className="flex justify-start" />
              {errors.recaptcha && (
                <p className="text-red-500 text-xs">{errors.recaptcha}</p>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={handleClose} className="flex-1">
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isSubmitting ? "Scheduling…" : "Schedule Visit"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
