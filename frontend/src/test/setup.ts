import '@testing-library/jest-dom';
import { configure } from '@testing-library/react';

// Cold lazy imports can take longer than Testing Library's 1s default in jsdom.
configure({ asyncUtilTimeout: 5000 });
