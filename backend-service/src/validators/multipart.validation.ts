import multiparty from "multiparty"
import type { NextFunc, HttpRequest, HttpResponse } from "../core/Types"

export const multipartMiddleware = (req: HttpRequest, res: HttpResponse, next: NextFunc) => {
  const form = new multiparty.Form()

  form.parse(req, (err, fields, files) => {
    if (err) {
      return res.status(500).json({ error: "Error parsing form data" })
    }

    // Convert fields from arrays to single values
    const parsedFields: { [key: string]: string } = {}
    Object.keys(fields).forEach((key) => {
      parsedFields[key] = fields[key][0]
    })

    req.body = {
        ...parsedFields,
        image: files.thumbnailImage ? files.thumbnailImage[0] : undefined,
    }

    next()
  })
}
