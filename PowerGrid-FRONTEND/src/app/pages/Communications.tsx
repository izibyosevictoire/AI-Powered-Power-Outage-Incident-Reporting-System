import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { MessageSquare, Send, Mail, Smartphone, CheckCircle2 } from "lucide-react";

const messages = [
  {
    id: 1,
    incident: "INC-2024-0032",
    recipient: "Jean Uwamahoro",
    type: "SMS",
    content: "Your incident INC-2024-0032 has been received. Estimated restoration: 18:00",
    time: "14:35",
    status: "Delivered",
  },
  {
    id: 2,
    incident: "INC-2024-0032",
    recipient: "245 customers",
    type: "Broadcast SMS",
    content: "Power outage in Kimironko area. Team dispatched. Estimated restoration: 18:00",
    time: "14:40",
    status: "Delivered",
  },
  {
    id: 3,
    incident: "INC-2024-0031",
    recipient: "Mary Uwimana",
    type: "Email",
    content: "Update: Our team has arrived and is working to resolve the issue.",
    time: "15:10",
    status: "Sent",
  },
  {
    id: 4,
    incident: "INC-2024-0030",
    recipient: "532 customers",
    type: "Broadcast SMS",
    content: "Power outage in Musanze resolved. Service restored.",
    time: "16:30",
    status: "Delivered",
  },
];

const templates = [
  {
    name: "Incident Received",
    content: "Your incident {INCIDENT_ID} has been received. Estimated restoration: {ETA}",
  },
  {
    name: "Team Dispatched",
    content: "Our team has been dispatched to your location. ETA: {ETA}",
  },
  {
    name: "On Site",
    content: "Our team has arrived on site and is working to resolve the issue.",
  },
  {
    name: "Resolved",
    content: "Your incident {INCIDENT_ID} has been resolved. Thank you for your patience.",
  },
  {
    name: "Outage Alert",
    content: "Power outage in {AREA}. Team dispatched. Estimated restoration: {ETA}",
  },
];

export default function Communications() {
  const [selectedIncident, setSelectedIncident] = useState("");
  const [messageType, setMessageType] = useState("sms");
  const [messageContent, setMessageContent] = useState("");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customer Communications</h1>
          <p className="text-gray-600">Send updates and manage customer communications</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <MessageSquare className="w-8 h-8 text-[#005BAA]" />
              <div>
                <p className="text-sm text-gray-600">Total Sent</p>
                <p className="text-2xl font-bold text-gray-900">1,243</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Smartphone className="w-8 h-8 text-green-600" />
              <div>
                <p className="text-sm text-gray-600">SMS Sent</p>
                <p className="text-2xl font-bold text-gray-900">987</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Mail className="w-8 h-8 text-purple-600" />
              <div>
                <p className="text-sm text-gray-600">Emails Sent</p>
                <p className="text-2xl font-bold text-gray-900">256</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-8 h-8 text-orange-600" />
              <div>
                <p className="text-sm text-gray-600">Delivery Rate</p>
                <p className="text-2xl font-bold text-gray-900">98%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Compose Message */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Compose Message</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="compose">
              <TabsList className="w-full justify-start mb-4">
                <TabsTrigger value="compose">Compose</TabsTrigger>
                <TabsTrigger value="templates">Templates</TabsTrigger>
              </TabsList>

              <TabsContent value="compose" className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Incident</label>
                  <Select value={selectedIncident} onValueChange={setSelectedIncident}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select incident" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="INC-2024-0032">INC-2024-0032 - Kimironko Outage</SelectItem>
                      <SelectItem value="INC-2024-0031">INC-2024-0031 - Remera Voltage</SelectItem>
                      <SelectItem value="INC-2024-0030">INC-2024-0030 - Musanze Transformer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Message Type</label>
                  <Select value={messageType} onValueChange={setMessageType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sms">SMS</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="both">SMS + Email</SelectItem>
                      <SelectItem value="broadcast">Broadcast SMS</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Recipients</label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select recipients" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="reporter">Incident Reporter Only</SelectItem>
                      <SelectItem value="affected">All Affected Customers</SelectItem>
                      <SelectItem value="area">Entire Area</SelectItem>
                      <SelectItem value="custom">Custom List</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Message</label>
                  <Textarea
                    placeholder="Type your message..."
                    value={messageContent}
                    onChange={(e) => setMessageContent(e.target.value)}
                    rows={6}
                  />
                  <p className="text-xs text-gray-500">
                    {messageContent.length} / {messageType === "sms" || messageType === "broadcast" ? "160" : "500"} characters
                  </p>
                </div>

                <div className="flex gap-2">
                  <Button className="flex-1">
                    <Send className="w-4 h-4 mr-2" />
                    Send Message
                  </Button>
                  <Button variant="outline">Preview</Button>
                </div>
              </TabsContent>

              <TabsContent value="templates" className="space-y-3">
                {templates.map((template, idx) => (
                  <div
                    key={idx}
                    className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                    onClick={() => setMessageContent(template.content)}
                  >
                    <h4 className="font-medium text-gray-900 mb-2">{template.name}</h4>
                    <p className="text-sm text-gray-600">{template.content}</p>
                  </div>
                ))}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Message History */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Messages</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {messages.map((message) => (
                <div key={message.id} className="p-3 border border-gray-200 rounded-lg">
                  <div className="flex items-start justify-between mb-2">
                    <Badge variant="outline">{message.type}</Badge>
                    <span className="text-xs text-gray-500">{message.time}</span>
                  </div>
                  <p className="text-sm font-medium text-gray-900 mb-1">{message.incident}</p>
                  <p className="text-xs text-gray-600 mb-2">To: {message.recipient}</p>
                  <p className="text-sm text-gray-700 mb-2">{message.content}</p>
                  <div className="flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-green-600" />
                    <span className="text-xs text-green-600">{message.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Communication Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Communication Preferences</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-3">
              <h4 className="font-medium text-gray-900">Automatic Notifications</h4>
              <div className="space-y-2">
                {[
                  "Incident received confirmation",
                  "Team dispatched notification",
                  "Status update notifications",
                  "Resolution confirmation",
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded" />
                    <label className="text-sm text-gray-700">{item}</label>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-medium text-gray-900">Channels</h4>
              <div className="space-y-2">
                {["SMS enabled", "Email enabled", "In-app notifications", "Push notifications"].map(
                  (item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input type="checkbox" defaultChecked className="rounded" />
                      <label className="text-sm text-gray-700">{item}</label>
                    </div>
                  )
                )}
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-medium text-gray-900">Languages</h4>
              <div className="space-y-2">
                {["English", "Kinyarwanda", "French", "Auto-detect"].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      defaultChecked={idx < 2}
                      className="rounded"
                    />
                    <label className="text-sm text-gray-700">{item}</label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
