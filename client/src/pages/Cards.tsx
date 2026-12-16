import CardPanel from '../features/cards/CardPanel';
import { cardTotal } from '../features/cards/cardUi';
import { useCardsOverview } from '../features/cards/useCardData';
import StatTile from '../features/dashboard/StatTile';
import PageLayout from '../styles/PageLayout';
import SpinnerMini from '../ui/SpinnerMini';
import { formatAmountRounded } from '../utils/dates';

export default function Cards() {
  const { cards, isPending, error } = useCardsOverview();

  return (
    <PageLayout>
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-3xl font-semibold tracking-wide text-primary sm:text-4xl">Cards</h1>
          <p className="mt-2 text-muted">Billing cycles, bills to pay, limit used and your rewards.</p>
        </div>

        {isPending ? (
          <SpinnerMini />
        ) : error ? (
          <p className="text-danger">Could not load cards: {error.message}</p>
        ) : (
          <div className="space-y-4 sm:space-y-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
              <StatTile
                label="Lifetime cashback"
                value={formatAmountRounded(cards.reduce((s, c) => s + cardTotal(c.card, c.rewards), 0))}
                detail="Both cards together"
              />
              {cards.map(({ card, rewards }) => (
                <StatTile
                  key={card.id}
                  label={card.name}
                  value={formatAmountRounded(cardTotal(card, rewards))}
                  detail={card.rewardType === 'POINTS' ? 'Points now plus points redeemed' : 'Cashback credited to the card'}
                />
              ))}
            </div>

            <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-2">
              {cards.map((c) => (
                <CardPanel key={c.card.id} data={c} />
              ))}
            </div>
          </div>
        )}
      </div>
    </PageLayout>
  );
}
