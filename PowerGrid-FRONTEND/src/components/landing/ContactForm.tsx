import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { submitContactApi } from "../../lib/contactApi";

type ContactFormProps = {
  onSuccess?: () => void;
};

export function ContactForm({ onSuccess }: ContactFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setError("");
        setSuccess("");
        setIsSubmitting(true);
        try {
          const response = await submitContactApi({
            name: name.trim(),
            email: email.trim(),
            subject: subject.trim(),
            message: message.trim(),
          });
          setSuccess(response.message);
          setName("");
          setEmail("");
          setSubject("");
          setMessage("");
          window.setTimeout(() => onSuccess?.(), 1200);
        } catch (submitError) {
          setError(submitError instanceof Error ? submitError.message : "Unable to send your message.");
        } finally {
          setIsSubmitting(false);
        }
      }}
    >
      {error ? (
        <p className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {success}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="contact-name" className="text-sm font-medium text-gray-700">
            Full name
          </label>
          <input
            id="contact-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-900 focus:border-[#005BAA] focus:outline-none focus:ring-2 focus:ring-[#005BAA]/20"
            placeholder="Your name"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="contact-email" className="text-sm font-medium text-gray-700">
            Email
          </label>
          <input
            id="contact-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-900 focus:border-[#005BAA] focus:outline-none focus:ring-2 focus:ring-[#005BAA]/20"
            placeholder="you@example.com"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="contact-subject" className="text-sm font-medium text-gray-700">
          Subject
        </label>
        <input
          id="contact-subject"
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          required
          className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-900 focus:border-[#005BAA] focus:outline-none focus:ring-2 focus:ring-[#005BAA]/20"
          placeholder="How can we help?"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="contact-message" className="text-sm font-medium text-gray-700">
          Message
        </label>
        <textarea
          id="contact-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          required
          minLength={10}
          rows={5}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-[#005BAA] focus:outline-none focus:ring-2 focus:ring-[#005BAA]/20"
          placeholder="Tell us about your outage, account question, or feedback..."
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#005BAA] px-6 text-sm font-semibold text-white transition hover:bg-[#003F7D] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Sending...
          </>
        ) : (
          "Send Message"
        )}
      </button>
    </form>
  );
}
