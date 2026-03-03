import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Lock } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-200 mb-6 text-sm">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 bg-slate-800 rounded-lg">
            <Lock className="w-5 h-5 text-slate-400" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-slate-200">Privacy Policy</h1>
            <p className="text-slate-500 text-sm">Last updated: March 2026</p>
          </div>
        </div>

        <div className="prose prose-invert prose-sm max-w-none space-y-6 text-slate-400 [&_h2]:text-slate-200 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:mt-8 [&_h2]:mb-3 [&_strong]:text-slate-300">

          <h2>1. Data We Collect</h2>
          <p>When you use PeptideTrack, we collect the following types of data:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Account data:</strong> Name and email address provided at registration.</li>
            <li><strong>Wellness logs:</strong> Sleep, energy, mood, recovery, focus, stress, hydration, and metabolism scores you manually enter.</li>
            <li><strong>Peptide logs:</strong> Peptide names, dosages, dates, times, and injection sites you record.</li>
            <li><strong>Cycle data:</strong> Peptide cycle names, schedules, frequencies, and completion records.</li>
            <li><strong>Goal data:</strong> Goals you create and your progress toward them.</li>
            <li><strong>Subscription data:</strong> Plan type, billing status, and Stripe customer identifiers (no full card data is stored).</li>
            <li><strong>Usage data:</strong> Pages visited, features used, and general app interactions for improving the product.</li>
          </ul>

          <h2>2. How We Use Your Data</h2>
          <p>Your data is used to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Power your wellness dashboard, cycle tracking, and analytics features.</li>
            <li>Generate AI-powered insights personalized to your logs and goals.</li>
            <li>Send you dose reminders and notifications (if enabled).</li>
            <li>Process and manage your subscription payments via Stripe.</li>
            <li>Improve platform features and user experience in aggregate (non-identifiable).</li>
          </ul>
          <p><strong>We do not sell your personal data.</strong> We do not share your individual health data with third parties for marketing purposes.</p>

          <h2>3. How Data Is Stored</h2>
          <p>Your data is stored securely in the Base44 cloud infrastructure. Wellness logs, peptide records, and cycle data are stored in a managed database with access controls restricting visibility to your account only.</p>
          <p>Subscription and payment data is processed and stored by <strong>Stripe</strong>, a PCI-compliant payment processor. PeptideTrack only stores Stripe customer and subscription IDs — never full card numbers or raw payment data.</p>

          <h2>4. How Data Is Protected</h2>
          <p>We implement the following measures to protect your data:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Encrypted data transmission via HTTPS/TLS.</li>
            <li>Authentication-gated access — your data is only readable when you are logged in.</li>
            <li>Role-based access controls limiting admin access to operational necessities.</li>
            <li>Regular infrastructure security reviews through the Base44 platform.</li>
          </ul>
          <p>No system is 100% secure. In the event of a data breach, we will notify affected users in accordance with applicable law.</p>

          <h2>5. Your Rights</h2>
          <p>You have the right to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Access:</strong> Request a copy of all data associated with your account.</li>
            <li><strong>Correction:</strong> Update or correct inaccurate data through the app.</li>
            <li><strong>Export:</strong> Download your data at any time from Settings → Export My Data.</li>
            <li><strong>Deletion:</strong> Request complete deletion of your account and all associated data.</li>
            <li><strong>Opt-out:</strong> Disable notifications and opt out of non-essential data collection.</li>
          </ul>

          <h2>6. Data Deletion</h2>
          <p>To delete your account and all associated data:</p>
          <ol className="list-decimal pl-5 space-y-1">
            <li>Go to <strong>Settings</strong> in the app.</li>
            <li>Request account deletion (or contact support).</li>
            <li>All personal data — including wellness logs, peptide records, and cycle history — will be permanently deleted within 30 days.</li>
          </ol>
          <p>Note: Stripe retains billing records independently as required by financial compliance regulations.</p>

          <h2>7. Cookies & Analytics</h2>
          <p>We use minimal session cookies necessary for authentication. We may use anonymized, aggregate analytics to understand how features are used — this data is never tied to your personal identity.</p>

          <h2>8. Changes to This Policy</h2>
          <p>We may update this Privacy Policy from time to time. We will notify you of significant changes via the app. Continued use after changes are posted constitutes acceptance.</p>

          <h2>9. Contact</h2>
          <p>For privacy-related requests or questions, please contact us through the Settings page or your account dashboard.</p>

        </div>
      </div>
    </div>
  );
}