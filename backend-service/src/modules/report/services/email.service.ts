import { IMailer, IMail } from "../../../core/IMailer";
import { SMTPConf } from "../../../core/Config";
import nodemailer from "nodemailer";
import Mail from "nodemailer/lib/mailer";

export class EmailService {

    public async sendEmail(data: { EMAIL: string; PATIENTNAME: string; LAB_REPORT: string }[]): Promise<void> {
        try {
            // Set up the email transporter
            const transporter = nodemailer.createTransport({
                // host: "smtp.your-email-provider.com", // Replace with your SMTP server
                // port: 587, // Replace with your SMTP port
                // secure: false, // Use true for 465 (SSL) or false for other ports
                // auth: {
                //     user: "your-email@example.com", // Replace with your email
                //     pass: "your-email-password", // Replace with your email password
                // },

                service: 'gmail',
                auth: {
                    user: 'jewel.aust1995@gmail.com',
                    pass: 'uass ailv yxnr oddt',
                },
            });

            // Loop through the data array and send an email for each entry
            for (const record of data) {
                const { EMAIL, PATIENTNAME, LAB_REPORT } = record;

                const mailOptions = {
                    from: "jewel.aust1995@gmail.com", // Replace with your email
                    to: 'jewel.aust1995@gmail.com',
                    subject: `Lab Report for ${PATIENTNAME}`,
                    html: `
                        <p>Dear ${PATIENTNAME},</p>
                        <p>Please find your lab report using the link below:</p>
                        <p><a href="${LAB_REPORT}" target="_blank">Download Lab Report</a></p>
                        <p>Best regards,</p>
                        <p>Your Organization</p>
                    `,
                };

                // Send the email
                await transporter.sendMail(mailOptions);
                console.log(`Email sent to ${EMAIL}`);
            }
        } catch (error) {
            console.error("Error in sendEmail:", error);
            throw new Error("Failed to send email(s)");
        }
    }
}