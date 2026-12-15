# Seed data

`products.json` and `categories.json` are a snapshot of the product data served by
[DummyJSON](https://dummyjson.com), whose source is [Ovi/DummyJSON](https://github.com/Ovi/DummyJSON).

| File              | Request                                         | Holds                                           |
| ----------------- | ----------------------------------------------- | ----------------------------------------------- |
| `products.json`   | `GET https://dummyjson.com/products?limit=0`    | 194 products, each with 3 reviews (582 reviews) |
| `categories.json` | `GET https://dummyjson.com/products/categories` | 24 categories                                   |

- Fetched on 2026-12-02 at 17:16 UTC. The counts above are what the live API returned at that time.
- Each file is the response body as the API returned it, only re-indented. No value was changed.
- `products.json` keeps the response envelope: the products are under its `products` key.
- The `images` and `thumbnail` addresses still point at DummyJSON's own server, `cdn.dummyjson.com`.
  The images themselves are not copied here.
- Every reviewer email is on DummyJSON's placeholder domain, `x.dummyjson.com`.

## License

DummyJSON is distributed under the MIT License. This is the text of the `LICENSE` file in its repository:

```
The MIT License (MIT)

DummyJSON - Muhammad Ovi (Owais)

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```
