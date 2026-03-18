/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import Analytics from './pages/Analytics';
import BlendLibrary from './pages/BlendLibrary';
import Assessment from './pages/Assessment';
import CycleCalendar from './pages/CycleCalendar';
import HealthDisclaimer from './pages/HealthDisclaimer';
import Home from './pages/Home';
import Integrations from './pages/Integrations';
import LogPeptide from './pages/LogPeptide';
import PeptideLibrary from './pages/PeptideLibrary';
import Premium from './pages/Premium';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Schedule from './pages/Schedule';
import Settings from './pages/Settings';
import TermsOfService from './pages/TermsOfService';
import WellnessCheck from './pages/WellnessCheck';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Analytics": Analytics,
    "BlendLibrary": BlendLibrary,
    "Assessment": Assessment,
    "CycleCalendar": CycleCalendar,
    "HealthDisclaimer": HealthDisclaimer,
    "Home": Home,
    "Integrations": Integrations,
    "LogPeptide": LogPeptide,
    "PeptideLibrary": PeptideLibrary,
    "Premium": Premium,
    "PrivacyPolicy": PrivacyPolicy,
    "Schedule": Schedule,
    "Settings": Settings,
    "TermsOfService": TermsOfService,
    "WellnessCheck": WellnessCheck,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};