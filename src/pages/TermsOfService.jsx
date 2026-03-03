import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Shield } from 'lucide-react';

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-200 mb-6 text-sm">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 bg-slate-800 rounded-lg">
            <Shield className="w-5 h-5 text-slate-400" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-slate-200">Terms of Service</h1>
            <p className="text-slate-500 text-sm">Last updated: March 2026</p>
          </div>
        </div>

        <div className="prose prose-invert prose-sm max-w-none space-y-6 text-slate-400 [&_h2]:text-slate-200 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:mt-8 [&_h2]:mb-3 [&_strong]:text-slate-300">

          <div className="bg-slate-900 border border-amber-500/30 rounded-xl p-4 text-amber-300 text-sm">
            <strong className="text-amber-400">Important:</strong> By using PeptideTrack, you agree to these terms. Please read them carefully before using the platform.
          </div>

          <h2>1. No Medical Advice</h2>
          <p>PeptideTrack is an educational and behavioral wellness tracking platform. <strong>It does not provide medical advice, diagnosis, or treatment.</strong> All content, including AI-generated insights, peptide information, cycle suggestions, and wellness scores, is provided for educational and informational purposes only.</p>
          <p>Nothing on this platform should be construed as medical advice. Always consult a licensed healthcare professional before making any health, medical, or wellness decisions, including starting, stopping, or changing any peptide or supplement protocol.</p>

          <h2>2. AI Limitations</h2>
          <p>PeptideTrack uses artificial intelligence to generate personalized wellness insights and recommendations. <strong>AI-generated content may be incomplete, inaccurate, or outdated.</strong> AI insights are based on patterns in your logged data and general research — they are not a substitute for professional medical evaluation.</p>
          <p>We make no guarantees regarding the accuracy, completeness, or reliability of any AI-generated content. You use AI features at your own risk and discretion.</p>

          <h2>3. Peptide Information is Educational Only</h2>
          <p>Information about peptides on this platform — including benefits, dosages, frequencies, and protocols — is drawn from publicly available research and is intended solely for educational purposes. <strong>This information does not constitute a recommendation or endorsement of any specific peptide, dosage, or protocol.</strong></p>
          <p>Peptide regulations vary by country and jurisdiction. It is your sole responsibility to understand and comply with the laws applicable to you.</p>

          <h2>4. User Assumes All Risk</h2>
          <p>By using PeptideTrack, you acknowledge and agree that:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>You use the platform entirely at your own risk.</li>
            <li>You are solely responsible for any decisions you make based on information provided by this platform.</li>
            <li>PeptideTrack is not responsible for any adverse health outcomes, injuries, or consequences resulting from your use of the platform or its content.</li>
          </ul>

          <h2>5. Limitation of Liability</h2>
          <p>To the maximum extent permitted by law, PeptideTrack, its owners, officers, employees, and affiliates shall not be liable for any direct, indirect, incidental, special, consequential, or punitive damages arising from your use of, or inability to use, the platform or its content.</p>

          <h2>6. No Warranties</h2>
          <p>The platform is provided "as is" and "as available" without any warranties of any kind, either express or implied, including but not limited to implied warranties of merchantability, fitness for a particular purpose, or non-infringement. We do not warrant that the platform will be uninterrupted, error-free, or free of harmful components.</p>

          <h2>7. Subscription Terms</h2>
          <p>PeptideTrack offers a paid Pro subscription at $5.99/month. By subscribing, you authorize recurring charges to your payment method. Subscriptions renew automatically unless cancelled before the renewal date. Cancellations take effect at the end of the current billing period — no partial refunds are issued.</p>
          <p>We reserve the right to change pricing with reasonable notice. Continued use after a price change constitutes acceptance of the new pricing.</p>

          <h2>8. Arbitration</h2>
          <p>Any disputes arising out of or relating to these Terms or your use of the platform shall be resolved through binding arbitration in accordance with the rules of the American Arbitration Association, rather than in court. <strong>You waive your right to a jury trial and to participate in a class action lawsuit.</strong></p>

          <h2>9. Prohibited Uses</h2>
          <p>You may not use PeptideTrack to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Violate any applicable laws or regulations.</li>
            <li>Resell, redistribute, or commercially exploit platform content without written permission.</li>
            <li>Attempt to reverse-engineer, hack, or disrupt the platform.</li>
            <li>Upload malicious content, spam, or fraudulent data.</li>
            <li>Impersonate any person or entity.</li>
          </ul>

          <h2>10. Changes to Terms</h2>
          <p>We may update these Terms at any time. Continued use of the platform after changes are posted constitutes your acceptance of the revised Terms.</p>

          <h2>11. Contact</h2>
          <p>For questions about these Terms, please contact us through the Settings page or your account dashboard.</p>

        </div>
      </div>
    </div>
  );
}