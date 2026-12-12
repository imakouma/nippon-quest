import { defineConfig } from '@playwright/test';
import mobile from './playwright.mobile.config';

export default defineConfig({ ...mobile, testMatch: ['journal-mobile.spec.ts'] });
