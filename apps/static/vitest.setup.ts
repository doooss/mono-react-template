import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// globals 를 켜지 않으므로 Testing Library 자동 cleanup 이 등록되지 않는다.
afterEach(() => cleanup());
