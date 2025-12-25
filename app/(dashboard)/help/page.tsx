'use client';

import { useState } from 'react';
import {
  Search,
  Book,
  MessageCircle,
  Mail,
  Phone,
  ChevronDown,
  ChevronUp,
  FileText,
  Video,
  ExternalLink,
  HelpCircle,
} from 'lucide-react';

const faqs = [
  {
    question: 'How do I add a new lead?',
    answer:
      'Navigate to the Leads page and click the "Add Lead" button in the top right corner. Fill in the lead details including title, company name, contact information, and estimated value. You can also assign the lead to a team member and set the priority level.',
  },
  {
    question: 'How do I move leads through the pipeline?',
    answer:
      'You can drag and drop leads between different stages in the Kanban board view. Simply click and hold on a lead card, then drag it to the desired stage column. The lead will automatically update its stage in the system.',
  },
  {
    question: 'How can I generate reports?',
    answer:
      'Go to the Dashboard to see overview reports and analytics. For detailed reports, you can export data from various pages using the export functionality. The Dashboard shows KPIs, pipeline overview, revenue trends, and recent activities.',
  },
  {
    question: 'How do I create an invoice for a won deal?',
    answer:
      'Navigate to the Invoices page and click "Create Invoice". Select a lead that has been marked as WON, add line items with descriptions and amounts, set the tax rate, and specify the due date. The invoice will be created in draft status.',
  },
  {
    question: 'Can I collaborate with my team on leads?',
    answer:
      'Yes! You can assign leads to team members, add notes and activities that everyone can see, and track all interactions in the lead detail view. Team members can see the activity timeline and add their own updates.',
  },
  {
    question: 'How do I change my password?',
    answer:
      'Go to your Profile page by clicking on your avatar and selecting "Profile". In the "Change Password" section, enter your current password followed by your new password. Make sure your new password meets the security requirements.',
  },
];

const quickLinks = [
  {
    icon: Book,
    title: 'Documentation',
    description: 'Read the full documentation',
    href: '#',
  },
  {
    icon: Video,
    title: 'Video Tutorials',
    description: 'Watch step-by-step guides',
    href: '#',
  },
  {
    icon: FileText,
    title: 'Release Notes',
    description: 'See what\'s new in each release',
    href: '#',
  },
  {
    icon: MessageCircle,
    title: 'Community Forum',
    description: 'Connect with other users',
    href: '#',
  },
];

export default function HelpPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);

  const filteredFaqs = faqs.filter(
    (faq) =>
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center">
        <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <HelpCircle className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-2xl font-bold">Help Center</h1>
        <p className="text-muted text-sm mt-1">
          Find answers to common questions and get support
        </p>
      </div>

      {/* Search */}
      <div className="relative max-w-xl mx-auto">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search for help..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-12 pr-4 py-3 bg-white border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-sm"
        />
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {quickLinks.map((link, index) => (
          <a
            key={index}
            href={link.href}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 hover:shadow-md transition-shadow group"
          >
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-3 group-hover:bg-primary/20 transition-colors">
              <link.icon className="w-5 h-5 text-primary" />
            </div>
            <h3 className="font-medium text-sm">{link.title}</h3>
            <p className="text-xs text-muted mt-1">{link.description}</p>
          </a>
        ))}
      </div>

      {/* FAQs */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100">
          <h2 className="font-semibold">Frequently Asked Questions</h2>
        </div>
        <div className="divide-y divide-gray-100">
          {filteredFaqs.length === 0 ? (
            <div className="p-8 text-center text-muted">
              No results found for &quot;{searchQuery}&quot;
            </div>
          ) : (
            filteredFaqs.map((faq, index) => (
              <div key={index} className="border-b border-gray-50 last:border-0">
                <button
                  onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                  className="flex items-center justify-between w-full p-5 text-left hover:bg-gray-50/50"
                >
                  <span className="font-medium text-sm pr-4">{faq.question}</span>
                  {expandedFaq === index ? (
                    <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  )}
                </button>
                {expandedFaq === index && (
                  <div className="px-5 pb-5">
                    <p className="text-sm text-gray-600 leading-relaxed">{faq.answer}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Contact Support */}
      <div className="bg-gradient-to-br from-primary to-primary/80 rounded-2xl p-6 text-white">
        <h2 className="text-lg font-semibold mb-2">Still need help?</h2>
        <p className="text-white/80 text-sm mb-5">
          Our support team is ready to assist you with any questions or issues.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a
            href="mailto:support@cmlabs.co"
            className="flex items-center gap-3 bg-white/10 rounded-xl p-4 hover:bg-white/20 transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <p className="font-medium text-sm">Email Support</p>
              <p className="text-xs text-white/70">support@cmlabs.co</p>
            </div>
          </a>
          <a
            href="#"
            className="flex items-center gap-3 bg-white/10 rounded-xl p-4 hover:bg-white/20 transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="font-medium text-sm">Live Chat</p>
              <p className="text-xs text-white/70">Mon-Fri, 9am-6pm</p>
            </div>
          </a>
          <a
            href="tel:+6221123456"
            className="flex items-center gap-3 bg-white/10 rounded-xl p-4 hover:bg-white/20 transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <p className="font-medium text-sm">Phone</p>
              <p className="text-xs text-white/70">+62 21 123 456</p>
            </div>
          </a>
        </div>
      </div>

      {/* Useful Resources */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h2 className="font-semibold mb-4">Useful Resources</h2>
        <div className="space-y-3">
          <a
            href="#"
            className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-xl transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                <Book className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="font-medium text-sm">Getting Started Guide</p>
                <p className="text-xs text-muted">Learn the basics of the CRM</p>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-gray-400" />
          </a>
          <a
            href="#"
            className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-xl transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
                <FileText className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <p className="font-medium text-sm">API Documentation</p>
                <p className="text-xs text-muted">Integrate with our API</p>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-gray-400" />
          </a>
          <a
            href="#"
            className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-xl transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center">
                <Video className="w-5 h-5 text-purple-500" />
              </div>
              <div>
                <p className="font-medium text-sm">Video Tutorials</p>
                <p className="text-xs text-muted">Watch detailed walkthroughs</p>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-gray-400" />
          </a>
        </div>
      </div>
    </div>
  );
}
