import { useState, useEffect } from 'react';
import { Copy, Save, FileText, MessageSquare, Mail, Linkedin, Phone, Users } from 'lucide-react';
import toast from 'react-hot-toast';

type TabType = 'whatsapp' | 'linkedin' | 'email' | 'demo' | 'objections';

const defaultScripts = {
  whatsapp_warm: `Hi [Name]! 

Quick question - still dominating [area/project] or have you moved to something new?

I've built something specifically for Dubai brokers and wanted you to see it first.

AI assistant that:
- Analyzes properties instantly (Claude Vision)
- Creates professional PDFs in 2 minutes
- Manages entire pipeline
- Has 8,000+ UAE properties loaded

Taking only 20 founding members at 50% lifetime discount (AED 499/month forever vs AED 999 regular).

60-day free trial. No credit card.

Want a quick 10-min demo this week? I'll show you live.

- Sasani`,

  whatsapp_cold: `Hi [Name]!

I'm Sasani - built an AI platform specifically for Dubai real estate brokers.

Atlas AI helps you:
- Analyze properties in seconds (AI-powered)
- Generate professional presentations instantly
- Manage your entire client pipeline
- Access 8,000+ pre-loaded UAE properties

Opening only 20 founding member spots at 50% lifetime discount (AED 499 vs AED 999).

Quick 10-minute demo? I'll show you exactly how it works.`,

  whatsapp_followup_3days: `Hey [Name]! 

Following up on my message about Atlas AI.

Quick question: Would a 5-minute screen recording demo work better than a call? I can show you exactly how it works.

OR

If timing isn't right, totally understand! Who else on your team should I talk to about AI tools?`,

  whatsapp_followup_7days: `[Name] - checking in one last time.

I've helped 5 brokers close 30% more deals using Atlas AI.

If you're interested in seeing how, let me know. Otherwise, happy to connect you with someone on your team who might benefit.

Cheers!`,

  whatsapp_interested: `Awesome! Let's schedule that demo.

What works better for you:
• Tomorrow [Day] at [Time1] or [Time2]
• [Day] at [Time1] or [Time2]

I'll send you a quick Zoom link. Takes 15 mins max.

Looking forward to showing you what Atlas can do! 🚀`,

  linkedin: `[Name], hope business is strong!

I've built an AI platform for Dubai brokers after 10 years of feeling the same pain points we all have.

Atlas AI = Property intelligence + AI analysis + CRM + 8K properties.

Offering 20 founding spots at 50% forever + 60-day trial.

Quick demo? Takes 10 mins.`,

  email: `Subject: Founding Member Invitation - Atlas AI

Hi [Name],

After 10 years in Dubai real estate, I built something I wish existed when I started.

Atlas AI uses artificial intelligence to:
- Instantly analyze properties and generate insights
- Create professional presentations in minutes
- Manage your entire client pipeline
- Access 8,000+ pre-loaded UAE properties

I'm opening only 20 founding member spots with:
✓ 50% lifetime discount (AED 499 vs AED 999)
✓ 60-day free trial
✓ Personal onboarding from me
✓ Direct support line

Given your [mention their specialty], you're exactly who I built this for.

15-minute demo this week?

[Your available times]

Best,
Dr. Siyamak Sasani
+971 [your number]`,

  demo_discovery: `**DISCOVERY (Mins 1-5)**

Ask these questions and LISTEN:
• "What's your typical process for finding properties for clients?"
• "What takes the most time in your day?"
• "How many active buyers do you usually have?"
• "What tools are you using now? What's frustrating about them?"

Goal: Understand their pain points before showing solution`,

  demo_flow: `**DEMO FLOW (Mins 6-20)**

1. **Open Atlas AI Chat (5 mins)**
   - "Let me show you the AI assistant"
   - Upload a property photo
   - Ask it: "Analyze this property and tell me if it's a good investment"
   - Let them see the magic happen
   - Show Vision API analyzing images

2. **Property Search (3 mins)**
   - "8,000+ properties pre-loaded"
   - Filter by area, bedrooms, price
   - Show how fast it is
   - Area-based search with autocomplete

3. **PDF Presentation Generator (4 mins)**
   - "Watch this - professional presentation in 2 minutes"
   - Show the 14-page branded output
   - "This normally takes you 30-60 minutes, right?"

4. **CRM & Tracking (3 mins)**
   - "Track all your clients in one place"
   - "WhatsApp integration"
   - Activity timeline and reminders
   - "Never lose a lead again"`,

  demo_close: `**CLOSING (Mins 21-25)**

1. "So, what do you think?"
   [Let them talk - this is KEY]

2. "This normally costs AED 999/month"

3. "Founding members get AED 499 forever - 50% locked in"

4. "Plus 60 days free to make sure it fits your workflow"

5. "I'm only taking 20 people, have [X] spots left"

6. "Want me to set up your account right now?"

If yes → Create account immediately
If hesitant → Handle objections below`,

  objections: [
    {
      objection: "I need to think about it",
      response: "Of course! What specifically are you thinking about? Let's address it now."
    },
    {
      objection: "Too expensive",
      response: "Compared to what? If this helps you close ONE extra deal, what's that worth? AED 50K? 100K? This costs AED 499/month."
    },
    {
      objection: "Not tech-savvy",
      response: "Perfect! That's why I do personal onboarding. I'll set everything up with you. Takes 20 minutes."
    },
    {
      objection: "Already using [tool]",
      response: "Great! How's it working? What's missing? [Then show how Atlas fills gaps]"
    },
    {
      objection: "Need to ask my manager",
      response: "Smart. Want to show them together? I can do a quick demo for both of you."
    },
    {
      objection: "No time right now",
      response: "I understand. That's exactly why Atlas saves you 10+ hours/week. When's a better time this week?"
    },
    {
      objection: "Send me more info",
      response: "I can, but honestly a 10-min demo shows you better than any PDF. How about Wednesday at 3pm?"
    }
  ]
};

export default function SalesResources() {
  const [activeTab, setActiveTab] = useState<TabType>('whatsapp');
  const [scripts, setScripts] = useState(defaultScripts);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('sales_resources');
    if (saved) {
      setScripts(JSON.parse(saved));
    }
  }, []);

  const saveScripts = () => {
    localStorage.setItem('sales_resources', JSON.stringify(scripts));
    setHasChanges(false);
    toast.success('Scripts saved successfully!');
  };

  const resetToDefaults = () => {
    if (confirm('Reset all scripts to defaults? This will overwrite your changes.')) {
      setScripts(defaultScripts);
      localStorage.setItem('sales_resources', JSON.stringify(defaultScripts));
      setHasChanges(false);
      toast.success('Scripts reset to defaults');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  const updateScript = (key: string, value: string | any[]) => {
    setScripts({ ...scripts, [key]: value });
    setHasChanges(true);
  };

  const tabs = [
    { id: 'whatsapp' as TabType, label: 'WhatsApp', icon: MessageSquare },
    { id: 'linkedin' as TabType, label: 'LinkedIn', icon: Linkedin },
    { id: 'email' as TabType, label: 'Email', icon: Mail },
    { id: 'demo' as TabType, label: 'Demo Script', icon: Phone },
    { id: 'objections' as TabType, label: 'Objections', icon: Users }
  ];

  return (
    <div className="p-6">
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <FileText className="w-8 h-8 text-yellow-500" />
              Sales Resources
            </h1>
            <p className="text-gray-600 mt-2">Founding member outreach materials and scripts</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={resetToDefaults}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Reset to Defaults
            </button>
            {hasChanges && (
              <button
                onClick={saveScripts}
                className="px-6 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors flex items-center gap-2"
              >
                <Save className="w-5 h-5" />
                Save Changes
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-gray-200">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`px-6 py-3 font-medium transition-colors flex items-center gap-2 border-b-2 ${
              activeTab === id
                ? 'border-yellow-500 text-yellow-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <Icon className="w-5 h-5" />
            {label}
          </button>
        ))}
      </div>

      {/* WhatsApp Scripts */}
      {activeTab === 'whatsapp' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900">Warm Contact Script</h3>
              <button
                onClick={() => copyToClipboard(scripts.whatsapp_warm)}
                className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200"
              >
                <Copy className="w-5 h-5" />
              </button>
            </div>
            <textarea
              value={scripts.whatsapp_warm}
              onChange={(e) => updateScript('whatsapp_warm', e.target.value)}
              rows={14}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent font-mono text-sm"
            />
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900">Cold Contact Script</h3>
              <button
                onClick={() => copyToClipboard(scripts.whatsapp_cold)}
                className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200"
              >
                <Copy className="w-5 h-5" />
              </button>
            </div>
            <textarea
              value={scripts.whatsapp_cold}
              onChange={(e) => updateScript('whatsapp_cold', e.target.value)}
              rows={12}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent font-mono text-sm"
            />
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900">Follow-up (3 Days)</h3>
              <button
                onClick={() => copyToClipboard(scripts.whatsapp_followup_3days)}
                className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200"
              >
                <Copy className="w-5 h-5" />
              </button>
            </div>
            <textarea
              value={scripts.whatsapp_followup_3days}
              onChange={(e) => updateScript('whatsapp_followup_3days', e.target.value)}
              rows={8}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent font-mono text-sm"
            />
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900">Follow-up (7 Days - Final)</h3>
              <button
                onClick={() => copyToClipboard(scripts.whatsapp_followup_7days)}
                className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200"
              >
                <Copy className="w-5 h-5" />
              </button>
            </div>
            <textarea
              value={scripts.whatsapp_followup_7days}
              onChange={(e) => updateScript('whatsapp_followup_7days', e.target.value)}
              rows={6}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent font-mono text-sm"
            />
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900">Response: Interested</h3>
              <button
                onClick={() => copyToClipboard(scripts.whatsapp_interested)}
                className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200"
              >
                <Copy className="w-5 h-5" />
              </button>
            </div>
            <textarea
              value={scripts.whatsapp_interested}
              onChange={(e) => updateScript('whatsapp_interested', e.target.value)}
              rows={8}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent font-mono text-sm"
            />
          </div>
        </div>
      )}

      {/* LinkedIn Script */}
      {activeTab === 'linkedin' && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold text-gray-900">LinkedIn Outreach Message</h3>
            <button
              onClick={() => copyToClipboard(scripts.linkedin)}
              className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200"
            >
              <Copy className="w-5 h-5" />
            </button>
          </div>
          <textarea
            value={scripts.linkedin}
            onChange={(e) => updateScript('linkedin', e.target.value)}
            rows={10}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent font-mono text-sm"
          />
        </div>
      )}

      {/* Email Template */}
      {activeTab === 'email' && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold text-gray-900">Formal Email Template</h3>
            <button
              onClick={() => copyToClipboard(scripts.email)}
              className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200"
            >
              <Copy className="w-5 h-5" />
            </button>
          </div>
          <textarea
            value={scripts.email}
            onChange={(e) => updateScript('email', e.target.value)}
            rows={20}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent font-mono text-sm"
          />
        </div>
      )}

      {/* Demo Script */}
      {activeTab === 'demo' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900">Discovery Questions (Mins 1-5)</h3>
              <button
                onClick={() => copyToClipboard(scripts.demo_discovery)}
                className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200"
              >
                <Copy className="w-5 h-5" />
              </button>
            </div>
            <textarea
              value={scripts.demo_discovery}
              onChange={(e) => updateScript('demo_discovery', e.target.value)}
              rows={10}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent font-mono text-sm"
            />
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900">Demo Flow (Mins 6-20)</h3>
              <button
                onClick={() => copyToClipboard(scripts.demo_flow)}
                className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200"
              >
                <Copy className="w-5 h-5" />
              </button>
            </div>
            <textarea
              value={scripts.demo_flow}
              onChange={(e) => updateScript('demo_flow', e.target.value)}
              rows={22}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent font-mono text-sm"
            />
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900">Closing Script (Mins 21-25)</h3>
              <button
                onClick={() => copyToClipboard(scripts.demo_close)}
                className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200"
              >
                <Copy className="w-5 h-5" />
              </button>
            </div>
            <textarea
              value={scripts.demo_close}
              onChange={(e) => updateScript('demo_close', e.target.value)}
              rows={14}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent font-mono text-sm"
            />
          </div>
        </div>
      )}

      {/* Objection Handling */}
      {activeTab === 'objections' && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Objection Handling Guide</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Objection
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Response
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {scripts.objections.map((item, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <input
                          type="text"
                          value={item.objection}
                          onChange={(e) => {
                            const newObjections = [...scripts.objections];
                            newObjections[index].objection = e.target.value;
                            updateScript('objections', newObjections);
                          }}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent font-medium"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <textarea
                          value={item.response}
                          onChange={(e) => {
                            const newObjections = [...scripts.objections];
                            newObjections[index].response = e.target.value;
                            updateScript('objections', newObjections);
                          }}
                          rows={2}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => copyToClipboard(`${item.objection}\n\n${item.response}`)}
                          className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
