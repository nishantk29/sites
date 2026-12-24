# Running Order rules

These rules are the single source of truth. `public/js/engine.js` and `test/engine.test.js` follow this file.

## Setup

1. One player, one phone. No daily puzzle, streak or timer.
2. The game picks a secret order for a train of freight cars, and lines the same cars up behind the engine in another order.
3. Every car is different: Coal, Milk, Post, Logs, Hay, Sheep, Ice. A level uses the first 5, 6 or 7.

| Level | Cars | Trains |
| --- | --- | --- |
| Branch line | 5 | 7 |
| Main line | 6 | 8 |
| Goods yard | 7 | 9 |

4. Main line is the default. The last level you chose is remembered on this device.

## Playing

1. The only move is to swap two cars.
2. **Send the train** to check your order. You are told three numbers that add up to the number of cars:
   - **In place**: cars exactly where they belong.
   - **Move forward**: cars that belong nearer the engine.
   - **Move back**: cars that belong nearer the tail.
3. You are never told which car is which.
4. An order you have already sent cannot be sent again.
5. You win when every car is in place. You lose when the last train goes out wrong, and the game shows the order.

## Tips

Up to 2 per game. A tip moves one car to its true place (swapping it with whatever was there) and pins it, so it cannot be moved.

## Orders still fit

Under each sent train the game shows how many orders agree with every answer up to that train.
