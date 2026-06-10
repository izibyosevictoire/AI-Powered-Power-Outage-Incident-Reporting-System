import { useState } from "react";
import { useParams, useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  MapPin,
  Clock,
  User,
  Phone,
  Mail,
  Calendar,
  TrendingUp,
  MessageSquare,
  FileText,
  ArrowLeft,
  Edit,
  Image as ImageIcon,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";

const incidentData = {
  "INC-2024-0032": {
    id: "INC-2024-0032",
    type: "Power Outage",
    location: "Kigali, Kimironko",
    address: "KG 7 Ave, Block 12",
    district: "Gasabo",
    priority: "High",
    status: "In Progress",
    reportedTime: "2024-03-03 14:30",
    assignedTo: "Team Alpha",
    assignedTeam: ["John Kalisa (Lead)", "Mary Uwase", "Peter Nkusi"],
    affectedCustomers: 245,
    estimatedRestoration: "2024-03-03 18:00",
    contactName: "Jean Uwamahoro",
    contactPhone: "+250788123456",
    contactEmail: "jean.uwamahoro@email.com",
    accountNumber: "ACC-7821-9456",
    description: "Complete power loss in the area. Multiple customers reporting no electricity since 2:30 PM. Traffic lights affected.",
    category: "Distribution",
    cause: "Under Investigation",
    confidence: 0.87,
  },
};

const timeline = [
  {
    time: "14:30",
    date: "03 Mar 2024",
    status: "Reported",
    user: "Jean Uwamahoro",
    note: "Incident reported via mobile app",
  },
  {
    time: "14:35",
    date: "03 Mar 2024",
    status: "Verified",
    user: "System AI",
    note: "Automatically verified and classified as Power Outage (87% confidence)",
  },
  {
    time: "14:40",
    date: "03 Mar 2024",
    status: "Assigned",
    user: "Dispatch Manager",
    note: "Assigned to Team Alpha. ETA: 30 minutes",
  },
  {
    time: "15:10",
    date: "03 Mar 2024",
    status: "In Progress",
    user: "John Kalisa",
    note: "Team arrived on site. Investigating transformer at KG 7 Ave junction",
  },
];

const communications = [
  {
    time: "14:35",
    type: "SMS",
    recipient: "Jean Uwamahoro",
    message: "Your incident INC-2024-0032 has been received. Estimated restoration: 18:00",
  },
  {
    time: "14:40",
    type: "Broadcast SMS",
    recipient: "245 customers",
    message: "Power outage in Kimironko area. Team dispatched. Estimated restoration: 18:00",
  },
  {
    time: "15:10",
    type: "Email",
    recipient: "Jean Uwamahoro",
    message: "Update: Our team has arrived and is working to resolve the issue.",
  },
];

const attachments = [
  { name: "outage-photo-1.jpg", size: "2.3 MB", type: "image", time: "14:30" },
  { name: "transformer-inspection.pdf", size: "1.8 MB", type: "document", time: "15:15" },
];

const rootCauseCategories = [
  { label: "Equipment Failure", value: "equipment" },
  { label: "Weather Related", value: "weather" },
  { label: "Third-Party Damage", value: "third-party" },
  { label: "Operational Error", value: "operational" },
  { label: "Overload", value: "overload" },
];

export default function IncidentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [newNote, setNewNote] = useState("");
  const [status, setStatus] = useState("In Progress");

  const incident = incidentData[id as keyof typeof incidentData] || incidentData["INC-2024-0032"];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "Critical":
        return "bg-red-100 text-red-800";
      case "High":
        return "bg-orange-100 text-orange-800";
      case "Medium":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Resolved":
        return "bg-green-100 text-green-800";
      case "In Progress":
        return "bg-[#EAF3FC] text-gray-900";
      case "Assigned":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/incidents")}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Incidents
        </Button>
      </div>

      <div className="flex flex-col lg:flex-row justify-between items-start gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-bold text-gray-900">{incident.id}</h1>
            <Badge className={getPriorityColor(incident.priority)} variant="secondary">
              {incident.priority}
            </Badge>
            <Badge className={getStatusColor(incident.status)} variant="secondary">
              {incident.status}
            </Badge>
          </div>
          <p className="text-lg text-gray-700">{incident.type}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Edit className="w-4 h-4 mr-2" />
            Update Status
          </Button>
          <Button>Assign Team</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Incident Details */}
          <Card>
            <CardHeader>
              <CardTitle>Incident Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-600">Location</p>
                    <p className="font-medium text-gray-900">{incident.location}</p>
                    <p className="text-sm text-gray-600">{incident.address}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-600">Reported Time</p>
                    <p className="font-medium text-gray-900">{incident.reportedTime}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <User className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-600">Assigned Team</p>
                    <p className="font-medium text-gray-900">{incident.assignedTo}</p>
                    <ul className="text-sm text-gray-600 mt-1">
                      {incident.assignedTeam.map((member, idx) => (
                        <li key={idx}>{member}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-600">Est. Restoration</p>
                    <p className="font-medium text-gray-900">{incident.estimatedRestoration}</p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t">
                <p className="text-sm text-gray-600 mb-2">Description</p>
                <p className="text-gray-900">{incident.description}</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-4 border-t">
                <div>
                  <p className="text-sm text-gray-600">Category</p>
                  <p className="font-medium text-gray-900">{incident.category}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Affected Customers</p>
                  <p className="font-medium text-gray-900">{incident.affectedCustomers}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">District</p>
                  <p className="font-medium text-gray-900">{incident.district}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* AI Classification */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                AI Classification & Analysis
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-gray-600">Classification Confidence</span>
                  <span className="font-medium text-gray-900">{(incident.confidence * 100).toFixed(0)}%</span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-500"
                    style={{ width: `${incident.confidence * 100}%` }}
                  ></div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-[#EAF3FC] rounded-lg">
                  <p className="text-sm text-gray-600">Incident Type</p>
                  <p className="font-medium text-gray-900">{incident.type}</p>
                </div>
                <div className="p-3 bg-orange-50 rounded-lg">
                  <p className="text-sm text-gray-600">Probable Cause</p>
                  <p className="font-medium text-gray-900">{incident.cause}</p>
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium text-gray-900 mb-2">AI Recommendations</p>
                <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
                  <li>Dispatch team with transformer testing equipment</li>
                  <li>Check recent weather patterns for correlation</li>
                  <li>Review maintenance history for affected area</li>
                  <li>Consider temporary power rerouting if available</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Tabs */}
          <Card>
            <Tabs defaultValue="timeline">
              <CardHeader>
                <TabsList className="w-full justify-start">
                  <TabsTrigger value="timeline">Timeline</TabsTrigger>
                  <TabsTrigger value="communications">Communications</TabsTrigger>
                  <TabsTrigger value="rca">Root Cause Analysis</TabsTrigger>
                  <TabsTrigger value="attachments">Attachments</TabsTrigger>
                  <TabsTrigger value="notes">Notes</TabsTrigger>
                </TabsList>
              </CardHeader>
              <CardContent>
                <TabsContent value="timeline" className="space-y-4">
                  {timeline.map((event, idx) => (
                    <div key={idx} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="w-3 h-3 rounded-full bg-[#005BAA]"></div>
                        {idx < timeline.length - 1 && <div className="w-0.5 h-full bg-gray-300 my-1"></div>}
                      </div>
                      <div className="flex-1 pb-6">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline">{event.status}</Badge>
                          <span className="text-sm text-gray-500">
                            {event.time} - {event.date}
                          </span>
                        </div>
                        <p className="text-sm text-gray-900 mb-1">{event.note}</p>
                        <p className="text-xs text-gray-500">By {event.user}</p>
                      </div>
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="communications" className="space-y-4">
                  {communications.map((comm, idx) => (
                    <div key={idx} className="p-4 border border-gray-200 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <MessageSquare className="w-4 h-4 text-gray-400" />
                          <Badge variant="outline">{comm.type}</Badge>
                        </div>
                        <span className="text-sm text-gray-500">{comm.time}</span>
                      </div>
                      <p className="text-sm text-gray-600 mb-1">To: {comm.recipient}</p>
                      <p className="text-sm text-gray-900">{comm.message}</p>
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="rca" className="space-y-4">
                  <div className="p-4 bg-[#EAF3FC] border border-gray-200 rounded-lg">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-5 h-5 text-[#005BAA] mt-0.5" />
                      <div>
                        <p className="font-medium text-gray-900">Root Cause Analysis</p>
                        <p className="text-sm text-gray-900 mt-1">
                          Document the investigation findings and root cause of this incident
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="rootCause">Root Cause Category</Label>
                      <Select defaultValue="">
                        <SelectTrigger>
                          <SelectValue placeholder="Select root cause category" />
                        </SelectTrigger>
                        <SelectContent>
                          {rootCauseCategories.map((cat) => (
                            <SelectItem key={cat.value} value={cat.value}>
                              {cat.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="investigation">Investigation Summary</Label>
                      <Textarea
                        id="investigation"
                        placeholder="Describe the investigation process and findings..."
                        rows={4}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="contributingFactors">Contributing Factors</Label>
                      <Textarea
                        id="contributingFactors"
                        placeholder="List any contributing factors..."
                        rows={3}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="correctiveActions">Corrective Actions Taken</Label>
                      <Textarea
                        id="correctiveActions"
                        placeholder="Describe actions taken to resolve the issue..."
                        rows={3}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="preventiveMeasures">Preventive Measures Recommended</Label>
                      <Textarea
                        id="preventiveMeasures"
                        placeholder="Recommend measures to prevent recurrence..."
                        rows={3}
                      />
                    </div>

                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm font-medium text-gray-900 mb-2">Evidence & Documentation</p>
                      <div className="space-y-2">
                        <Button variant="outline" size="sm" className="w-full justify-start">
                          <ImageIcon className="w-4 h-4 mr-2" />
                          Attach Photos/Documents
                        </Button>
                      </div>
                    </div>

                    <Button className="w-full">Save Root Cause Analysis</Button>
                  </div>
                </TabsContent>

                <TabsContent value="attachments" className="space-y-4">
                  <div className="space-y-2">
                    <Button variant="outline" size="sm" className="w-full">
                      <ImageIcon className="w-4 h-4 mr-2" />
                      Upload Attachment
                    </Button>
                  </div>

                  {attachments.length > 0 ? (
                    <div className="space-y-2">
                      {attachments.map((file, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                          <div className="flex items-center gap-3">
                            {file.type === "image" ? (
                              <ImageIcon className="w-5 h-5 text-[#005BAA]" />
                            ) : (
                              <FileText className="w-5 h-5 text-gray-600" />
                            )}
                            <div>
                              <p className="text-sm font-medium text-gray-900">{file.name}</p>
                              <p className="text-xs text-gray-500">{file.size} • {file.time}</p>
                            </div>
                          </div>
                          <Button variant="ghost" size="sm">View</Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-sm text-gray-500 text-center py-8">
                      No attachments yet. Upload files above.
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="notes" className="space-y-4">
                  <div className="space-y-2">
                    <Textarea
                      placeholder="Add internal notes..."
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      rows={4}
                    />
                    <Button size="sm">Add Note</Button>
                  </div>
                  <div className="text-sm text-gray-500 text-center py-4">
                    No notes yet. Add the first note above.
                  </div>
                </TabsContent>
              </CardContent>
            </Tabs>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <User className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm text-gray-600">Reporter</p>
                  <p className="font-medium text-gray-900">{incident.contactName}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm text-gray-600">Phone</p>
                  <p className="font-medium text-gray-900">{incident.contactPhone}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm text-gray-600">Email</p>
                  <p className="font-medium text-gray-900">{incident.contactEmail}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm text-gray-600">Account Number</p>
                  <p className="font-medium text-gray-900">{incident.accountNumber}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Update Status */}
          <Card>
            <CardHeader>
              <CardTitle>Update Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Change Status</label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Reported">Reported</SelectItem>
                    <SelectItem value="Verified">Verified</SelectItem>
                    <SelectItem value="Assigned">Assigned</SelectItem>
                    <SelectItem value="In Progress">In Progress</SelectItem>
                    <SelectItem value="Resolved">Resolved</SelectItem>
                    <SelectItem value="Closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full">Update Status</Button>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start">
                <MessageSquare className="w-4 h-4 mr-2" />
                Send Update to Customer
              </Button>
              <Button variant="outline" className="w-full justify-start">
                <MapPin className="w-4 h-4 mr-2" />
                View on Map
              </Button>
              <Button variant="outline" className="w-full justify-start">
                <FileText className="w-4 h-4 mr-2" />
                Generate Report
              </Button>
            </CardContent>
          </Card>

          {/* SLA Monitoring */}
          <Card>
            <CardHeader>
              <CardTitle>SLA Monitoring</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Response Time</span>
                  <span className="text-sm text-green-600 font-medium">Within SLA</span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-green-500" style={{ width: '45%' }}></div>
                </div>
                <p className="text-xs text-gray-500 mt-1">40 min / 90 min target</p>
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Resolution Time</span>
                  <span className="text-sm text-[#005BAA] font-medium">In Progress</span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-[#EAF3FC]0" style={{ width: '65%' }}></div>
                </div>
                <p className="text-xs text-gray-500 mt-1">3.5 hrs / 6 hrs target</p>
              </div>

              <div className="pt-3 border-t">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <span className="text-sm text-gray-700">SLA Compliance: On Track</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}