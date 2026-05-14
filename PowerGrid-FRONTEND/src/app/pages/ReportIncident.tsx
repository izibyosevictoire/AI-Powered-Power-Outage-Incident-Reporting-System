import { useState } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Alert, AlertDescription } from "../components/ui/alert";
import { CheckCircle2, Upload, MapPin } from "lucide-react";
import { useAuth } from "../lib/auth-context";

export default function ReportIncident() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [submitted, setSubmitted] = useState(false);
  const [incidentNumber, setIncidentNumber] = useState("");
  const [incidentType, setIncidentType] = useState("");

  if (!user) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const generatedNumber = `INC-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000).toString().padStart(4, "0")}`;
    setIncidentNumber(generatedNumber);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardContent className="p-12 text-center">
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-green-600" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Incident Reported Successfully</h2>
            <p className="text-gray-600 mb-6">
              Your incident has been recorded and our team has been notified.
            </p>
            <div className="bg-gray-50 p-4 rounded-lg mb-6">
              <p className="text-sm text-gray-600 mb-1">Incident Reference Number</p>
              <p className="text-2xl font-bold text-gray-900">{incidentNumber}</p>
            </div>
            <Alert className="mb-6">
              <AlertDescription>
                Please save this reference number for tracking your incident. You will also receive an SMS and email confirmation.
              </AlertDescription>
            </Alert>
            <div className="flex gap-4 justify-center">
              <Button onClick={() => navigate(`/incidents/${incidentNumber}`)}>
                Track Incident
              </Button>
              <Button variant="outline" onClick={() => navigate("/")}>
                Go to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Report New Incident</CardTitle>
          <CardDescription>
            Fill out the form below to report a power outage or electrical incident
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Incident Type */}
            <div className="space-y-2">
              <Label htmlFor="incidentType">Incident Type *</Label>
              <Select value={incidentType} onValueChange={setIncidentType} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select incident type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="power-outage">Power Outage</SelectItem>
                  <SelectItem value="voltage-fluctuation">Voltage Fluctuation</SelectItem>
                  <SelectItem value="line-fault">Line Fault</SelectItem>
                  <SelectItem value="transformer-issue">Transformer Issue</SelectItem>
                  <SelectItem value="meter-issue">Meter Issue</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Location Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Location Information</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="province">Province *</Label>
                  <Select required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select province" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="kigali">Kigali</SelectItem>
                      <SelectItem value="northern">Northern Province</SelectItem>
                      <SelectItem value="southern">Southern Province</SelectItem>
                      <SelectItem value="eastern">Eastern Province</SelectItem>
                      <SelectItem value="western">Western Province</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="district">District *</Label>
                  <Input id="district" required placeholder="Enter district" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Street Address *</Label>
                <Input id="address" required placeholder="Enter street address or landmarks" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="accountNumber">Account Number (Optional)</Label>
                <Input id="accountNumber" placeholder="Your electricity account number" />
              </div>

              <Button type="button" variant="outline" className="w-full">
                <MapPin className="w-4 h-4 mr-2" />
                Pin Location on Map
              </Button>
            </div>

            {/* Incident Details */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Incident Details</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date">Date of Incident *</Label>
                  <Input id="date" type="date" required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="time">Time of Incident *</Label>
                  <Input id="time" type="time" required />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description of Issue *</Label>
                <Textarea
                  id="description"
                  required
                  placeholder="Please describe the incident in detail..."
                  rows={5}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="affectedAreas">Affected Areas/Streets (Optional)</Label>
                <Input
                  id="affectedAreas"
                  placeholder="e.g., KG 123 St, Neighborhood A"
                />
              </div>
            </div>

            {/* Contact Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Contact Information</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contactName">Contact Name *</Label>
                  <Input id="contactName" required placeholder="Your full name" />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contactPhone">Contact Phone *</Label>
                  <Input id="contactPhone" type="tel" required placeholder="+250..." />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="contactEmail">Contact Email</Label>
                <Input id="contactEmail" type="email" placeholder="your.email@example.com" />
              </div>
            </div>

            {/* Photo/Video Upload */}
            <div className="space-y-2">
              <Label htmlFor="attachments">Photo/Video Evidence (Optional)</Label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-gray-400 transition-colors cursor-pointer">
                <Upload className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                <p className="text-sm text-gray-600 mb-1">
                  Click to upload or drag and drop
                </p>
                <p className="text-xs text-gray-500">
                  PNG, JPG, MP4 up to 10MB
                </p>
                <input
                  type="file"
                  id="attachments"
                  multiple
                  accept="image/*,video/*"
                  className="hidden"
                />
              </div>
            </div>

            {/* Anonymous Reporting */}
            <div className="flex items-center gap-2">
              <input type="checkbox" id="anonymous" className="rounded" />
              <Label htmlFor="anonymous" className="font-normal cursor-pointer">
                Report anonymously (contact information will not be shared)
              </Label>
            </div>

            {/* Submit Button */}
            <div className="flex gap-4">
              <Button type="submit" className="flex-1">
                Submit Incident Report
              </Button>
              <Button type="button" variant="outline" onClick={() => navigate("/")}>
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}