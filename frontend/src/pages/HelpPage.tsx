import React from 'react';
import { useLanguageStore } from '../store';
import { Card, CardBody, PageHeader } from '../ui';

/** Trợ giúp: câu hỏi thường gặp (thay link email giả trước đây). Nội dung trong i18n `helpPage`. */
export const HelpPage: React.FC = () => {
  const { t } = useLanguageStore();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t.helpPage.title} description={t.helpPage.lead} />
      <div className="flex max-w-3xl flex-col gap-3">
        {t.helpPage.faq.map((item) => (
          <Card key={item.q}>
            <details className="group">
              <summary className="cursor-pointer list-none px-5 py-4 text-base font-bold text-ink marker:hidden">
                {item.q}
              </summary>
              <CardBody className="border-t border-line text-sm leading-relaxed text-ink-soft">{item.a}</CardBody>
            </details>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default HelpPage;
